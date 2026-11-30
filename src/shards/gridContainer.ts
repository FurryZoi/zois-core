import { u } from "../ui";
import { StyleModule } from "../shard-modules";
import { ContainerShard, ContainerShardContext } from "./container";

export interface GridContainerShardContext extends ContainerShardContext {
    templateColumns?: string
    templateRows?: string
    autoColumns?: string
    autoRows?: string
    autoFlow?: "row" | "column" | "dense" | "row dense" | "column dense"
    gap?: number
    rowGap?: number
    columnGap?: number
    alignItems?: "normal" | "stretch" | "center" | "start" | "end"
    alignContent?: "normal" | "stretch" | "center" | "start" | "end" | "space-between" | "space-around" | "space-evenly"
    justifyItems?: "legacy" | "normal" | "stretch" | "center" | "start" | "end"
    justifyContent?: "normal" | "center" | "start" | "end" | "space-between" | "space-around" | "space-evenly"
}

export class GridContainerShard extends ContainerShard {
    constructor(context: GridContainerShardContext) {
        super({
            ...context,
            modules: {
                ...context.modules,
                content: [
                    ...(context.modules?.content ?? []),
                    new StyleModule({
                        display: "grid",
                        gridTemplateColumns: context.templateColumns,
                        gridTemplateRows: context.templateRows,
                        gridAutoColumns: context.autoColumns,
                        gridAutoRows: context.autoRows,
                        gridAutoFlow: context.autoFlow,
                        gap: context.gap !== undefined ? u(context.gap) : undefined,
                        rowGap: context.rowGap !== undefined ? u(context.rowGap) : undefined,
                        columnGap: context.columnGap !== undefined ? u(context.columnGap) : undefined,
                        alignItems: context.alignItems,
                        alignContent: context.alignContent,
                        justifyItems: context.justifyItems,
                        justifyContent: context.justifyContent
                    })
                ]
            }
        });
    }
}