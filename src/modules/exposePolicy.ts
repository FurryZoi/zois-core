
export interface ExposePolicyOptions {
    immutable?: boolean
    returnValueImmutable?: boolean
}

export type ExposePolicy = Required<ExposePolicyOptions>;

const DEFAULT_EXPOSE_POLICY: ExposePolicy = {
    immutable: true,
    returnValueImmutable: false
};

const exposePolicies = new WeakMap<object, Map<PropertyKey, ExposePolicy>>();

export function ExposePolicy(options: ExposePolicyOptions = {}): PropertyDecorator & MethodDecorator {
    const policy: ExposePolicy = {
        ...DEFAULT_EXPOSE_POLICY,
        ...options
    };

    return (target: object, property: string | symbol) => {
        let policies = exposePolicies.get(target);

        if (!policies) {
            policies = new Map();
            exposePolicies.set(target, policies);
        }

        policies.set(property, policy);
    };
}

export function getExposePolicy(target: object, property: PropertyKey): ExposePolicy {
    let current: object | null = target;

    while (current) {
        const policy = exposePolicies.get(current)?.get(property);
        if (policy) return policy;

        current = Object.getPrototypeOf(current);
    }

    return DEFAULT_EXPOSE_POLICY;
}

function isObject(value: unknown): value is object {
    return value !== null && (typeof value === "object" || typeof value === "function");
}

const exposeProxyCache = new WeakMap<object, Map<boolean, object>>();

export function createExposeProxy<T extends object>(target: T, immutable = false): T {
    let proxies = exposeProxyCache.get(target);

    if (!proxies) {
        proxies = new Map();
        exposeProxyCache.set(target, proxies);
    }

    const cached = proxies.get(immutable);
    if (cached) return cached as T;

    const methodCache = new Map<PropertyKey, { value: Function, wrapper: Function }>();

    const proxy = new Proxy(target, {
        get(target, property) {
            const value = Reflect.get(target, property, target);
            const policy = getExposePolicy(target, property);

            if (typeof value === "function") {
                const cached = methodCache.get(property);
                if (cached?.value === value) return cached.wrapper;

                const wrapper = (...args: unknown[]) => {
                    const result = Reflect.apply(value, target, args);

                    return policy.returnValueImmutable && isObject(result)
                        ? createExposeProxy(result, true)
                        : result;
                };

                methodCache.set(property, { value, wrapper });

                return wrapper;
            }

            return (immutable || policy.immutable) && isObject(value)
                ? createExposeProxy(value, true)
                : value;
        },

        set(target, property, value) {
            if (immutable || getExposePolicy(target, property).immutable) return false;

            return Reflect.set(target, property, value, target);
        },

        deleteProperty(target, property) {
            if (immutable || getExposePolicy(target, property).immutable) return false;

            return Reflect.deleteProperty(target, property);
        },

        defineProperty(target, property, descriptor) {
            if (immutable || getExposePolicy(target, property).immutable) return false;

            return Reflect.defineProperty(target, property, descriptor);
        },

        setPrototypeOf() {
            return false;
        }
    });

    proxies.set(immutable, proxy);

    return proxy;
}
