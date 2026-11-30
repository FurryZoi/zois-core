import { u } from "../ui";
import { StyleModule } from "../shard-modules";
import { ContainerShard, ContainerShardContext } from "./container";

export interface FlexContainerShardContext extends ContainerShardContext {
    direction?: "row" | "row-reverse" | "column" | "column-reverse"
    wrap?: "nowrap" | "wrap" | "wrap-reverse"
    gap?: number
    rowGap?: number
    columnGap?: number
    alignItems?: "normal" | "stretch" | "center" | "start" | "end" | "flex-start" | "flex-end" | "baseline"
    alignContent?: "normal" | "stretch" | "center" | "start" | "end" | "flex-start" | "flex-end" | "space-between" | "space-around" | "space-evenly"
    justifyContent?: "normal" | "center" | "start" | "end" | "flex-start" | "flex-end" | "space-between" | "space-around" | "space-evenly"
}

export class FlexContainerShard extends ContainerShard {
    constructor(context: FlexContainerShardContext) {
        super({
            ...context,
            modules: {
                ...context.modules,
                content: [
                    ...(context.modules?.content ?? []),
                    new StyleModule({
                        display: "flex",
                        flexDirection: context.direction,
                        flexWrap: context.wrap,
                        gap: context.gap !== undefined ? u(context.gap) : undefined,
                        rowGap: context.rowGap !== undefined ? u(context.rowGap) : undefined,
                        columnGap: context.columnGap !== undefined ? u(context.columnGap) : undefined,
                        alignItems: context.alignItems,
                        alignContent: context.alignContent,
                        justifyContent: context.justifyContent
                    })
                ]
            }
        });
    }
}