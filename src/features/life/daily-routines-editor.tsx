import { ListChecks, Plus } from "lucide-react";
import { FormSection } from "@/components/common/form-section";
import { IconPicker } from "@/components/common/icon-picker";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddItemRow } from "@/features/life/add-item-row";
import { RoutineBlock } from "@/features/life/routine-block";
import type { ChallengeDraft } from "@/features/life/use-challenge-draft";
import type { RoutineCategory, RoutineItem } from "@/types/life";

/**
 * The daily routines: categories with a name, an icon and colour, and their items. Deleting asks
 * first, so `onDeleteCategory` / `onDeleteItem` only ask the dialog to open its confirmation.
 */
export function DailyRoutinesEditor({
  d,
  onDeleteCategory,
  onDeleteItem,
}: {
  d: ChallengeDraft;
  onDeleteCategory: (category: RoutineCategory) => void;
  onDeleteItem: (category: RoutineCategory, item: RoutineItem) => void;
}) {
  return (
    <FormSection
      title="Daily routines"
      aside={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 bg-card px-2 text-xs"
          onClick={d.addCategory}
        >
          <Plus className="size-3.5" /> Add category
        </Button>
      }
    >
      {d.draft.categories.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No categories yet. Add one (Morning, Body, Trading…) and put your daily items in it.
        </p>
      )}
      <div className="grid gap-3">
        {d.draft.categories.map((category) => (
          <RoutineBlock key={category.id} color={category.color}>
            <div className="flex items-center gap-2">
              <Input
                name={`category-${category.id}`}
                aria-label="Category name"
                placeholder="Category name, e.g. Morning"
                className="h-9 font-medium"
                value={category.label}
                onChange={(e) => d.renameCategory(category.id, e.target.value)}
              />
              <RowActions>
                <DeleteAction
                  size="md"
                  label={`Delete category ${category.label || "(unnamed)"}`}
                  onClick={() => onDeleteCategory(category)}
                />
              </RowActions>
            </div>
            <IconPicker
              kind={category.iconKind}
              value={category.iconValue}
              color={category.color}
              fallback={ListChecks}
              onChange={(look) => d.setLook(category.id, look)}
            />
            {category.items.map((item) => (
              <div key={item.id} className="group/actions flex items-center gap-2">
                <Input
                  name={`item-${item.id}`}
                  aria-label="Item"
                  className="h-8 text-sm"
                  value={item.text}
                  onChange={(e) => d.renameItem(category.id, item.id, e.target.value)}
                />
                <RowActions>
                  <DeleteAction
                    label={`Delete item ${item.text || "(empty)"}`}
                    onClick={() => onDeleteItem(category, item)}
                  />
                </RowActions>
              </div>
            ))}
            <AddItemRow
              label={category.label || "this category"}
              onAdd={(text) => d.addItem(category.id, text)}
            />
          </RoutineBlock>
        ))}
      </div>
    </FormSection>
  );
}
