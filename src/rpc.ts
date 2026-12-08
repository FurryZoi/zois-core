import { MOD_DATA } from ".";
import { logger } from "./logging";
import { BaseModule, modulesManager } from "./modules";

export interface RPCFunctionMap {
    "getModule": {
        payload: string
        result: Readonly<BaseModule> | null
    }
}

type RPCFunctionName = Extract<keyof RPCFunctionMap, string>;

type RPCFunctionPayload<T extends RPCFunctionName> =
    RPCFunctionMap[T] extends { payload: infer P } ? P : never;

type RPCFunctionResult<T extends RPCFunctionName> =
    RPCFunctionMap[T] extends { result: infer R } ? R : never;

type RPCFunctionAddress = `${string}:${RPCFunctionName}`;

type RPCFunctionNameFromAddress<T extends RPCFunctionAddress> =
    T extends `${string}:${infer N}` ? Extract<N, RPCFunctionName> : never;

type RPCCallArguments<T extends RPCFunctionName> =
    [RPCFunctionPayload<T>] extends [void]
    ? [payload?: undefined, timeoutMs?: number]
    : [payload: RPCFunctionPayload<T>, timeoutMs?: number];

type RPCHandler = (
    payload: unknown,
    sender: string
) => unknown | Promise<unknown>;

const createdBuses: Map<string, RPCBus> = new Map();

function parseRPCAddress(address: string): {
    addonKey: string;
    functionName: string;
} {
    const separator: number = address.indexOf(":");

    if (
        separator <= 0 ||
        separator === address.length - 1 ||
        address.indexOf(":", separator + 1) !== -1
    ) {
        throw new Error(`Invalid RPC address "${address}"`);
    }

    return {
        addonKey: address.slice(0, separator),
        functionName: address.slice(separator + 1)
    };
}

export class RPCBus {
    readonly #id: string;

    private readonly endpoints: Map<string, RPCHandler> = new Map();

    /**
     * Returns the unique identifier of this RPC bus.
     */
    public get id(): string {
        return this.#id;
    }

    /**
     * Creates an RPC bus instance.
     *
     * @param id - Unique addon identifier.
     */
    public constructor(id: string) {
        this.#id = id;
    }

    /**
     * Registers a remote function that can be called by other addons.
     *
     * The function name and its payload and result types must be
     * declared in RPCFunctionMap.
     *
     * @param name - Name of the remote function.
     * @param handler - Function executed when a remote call is received.
     * @returns A function that unregisters the remote function.
     * @throws {Error} If the function name is invalid or already registered.
     */
    public expose<T extends RPCFunctionName>(
        name: T,
        handler: (
            payload: RPCFunctionPayload<T>,
            sender: string
        ) => RPCFunctionResult<T> | Promise<RPCFunctionResult<T>>
    ): () => void {
        const functionName: string = name;

        if (!functionName.trim() || functionName.includes(":")) {
            throw new Error(`Invalid RPC function name "${functionName}"`);
        }

        if (this.endpoints.has(functionName)) {
            throw new Error(`RPC function "${functionName}" is already registered`);
        }

        const registeredHandler: RPCHandler = (
            payload: unknown,
            sender: string
        ): unknown | Promise<unknown> => {
            return handler(payload as RPCFunctionPayload<T>, sender);
        };

        this.endpoints.set(functionName, registeredHandler);

        return (): void => {
            if (this.endpoints.get(functionName) === registeredHandler) {
                this.endpoints.delete(functionName);
            }
        };
    }

    /**
     * Calls a remote function registered by another addon.
     *
     * The address must follow the "addon_key:functionName" format.
     * Payload and result types are inferred from RPCFunctionMap.
     *
     * @param address - Addon identifier and function name.
     * @param args - Function payload and optional timeout in milliseconds.
     * @returns A promise containing the remote function result.
     * @throws {Error} If the address is invalid, the addon or function
     * cannot be found, or the call times out.
     */
    public async call<TAddress extends RPCFunctionAddress>(
        address: TAddress,
        ...args: RPCCallArguments<RPCFunctionNameFromAddress<TAddress>>
    ): Promise<RPCFunctionResult<RPCFunctionNameFromAddress<TAddress>>> {
        const { addonKey, functionName } = parseRPCAddress(address);
        const [payload, timeoutMs = 10000] = args;

        if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
            throw new Error("Timeout must be greater than zero");
        }

        const targetBus: RPCBus | undefined = createdBuses.get(addonKey);

        if (!targetBus) {
            throw new Error(`RPCBus "${addonKey}" not found`);
        }

        const handler: RPCHandler | undefined = targetBus.endpoints.get(functionName);

        if (!handler) {
            throw new Error(`RPC function "${address}" not found`);
        }

        let timeout: ReturnType<typeof setTimeout> | undefined;

        try {
            const execution: Promise<unknown> = Promise.resolve().then(() => {
                return handler(payload, this.id);
            });

            const timeoutPromise: Promise<never> = new Promise((_, reject) => {
                timeout = setTimeout(() => {
                    reject(new Error(`RPC call "${address}" timed out`));
                }, timeoutMs);
            });

            return await Promise.race([
                execution,
                timeoutPromise
            ]) as RPCFunctionResult<RPCFunctionNameFromAddress<TAddress>>;
        } finally {
            if (timeout !== undefined) {
                clearTimeout(timeout);
            }
        }
    }
}

/**
 * Creates and registers a new RPC bus for an addon.
 *
 * Each addon identifier can only be registered once.
 *
 * @param id - Unique addon identifier.
 * @returns A new RPCBus instance.
 * @throws {Error} If the identifier is empty, contains a colon,
 * or has already been registered.
 */
export function getRPCBus(id: string): RPCBus {
    if (typeof id !== "string" || id.trim() === "") {
        throw new Error("id must be a non-empty string");
    }

    if (id.includes(":")) {
        throw new Error('id must not contain ":"');
    }

    if (createdBuses.has(id)) {
        throw new Error(`RPCBus with id "${id}" already exists`);
    }

    const bus = new RPCBus(id);
    createdBuses.set(id, bus);

    return bus;
}

export let rpcBus: RPCBus | null = null;

export function initRPCBus() {
    try {
        rpcBus = window.ZOIS_CORE.getRPCBus(MOD_DATA.name);
        rpcBus?.expose("getModule", (payload) => {
            const module = modulesManager.get(payload);
            if (!module) return null;

            const boundMethods = new WeakMap<Function, Function>();

            return new Proxy(module, {
                get(target, property) {
                    const value = Reflect.get(target, property, target);

                    if (typeof value !== "function") return value;

                    if (!boundMethods.has(value)) {
                        boundMethods.set(value, value.bind(target));
                    }

                    return boundMethods.get(value);
                },

                set() {
                    return false;
                },

                deleteProperty() {
                    return false;
                },

                defineProperty() {
                    return false;
                },

                setPrototypeOf() {
                    return false;
                }
            });
        });
        logger.log("Initialized RPCBus");
    } catch (e) {
        logger.error("Failed to initialize RPCBus:", e);
    }
}
