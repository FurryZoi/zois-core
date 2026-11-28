interface Window {
    ZOIS_CORE: {
        version: string
        getEventBus: typeof import("../events").getEventBus
        getRPCBus: typeof import("../rpc").getRPCBus
        getDependents: typeof import("../shared").getDependents
        addDependent: typeof import("../shared").addDependent
    }
}
