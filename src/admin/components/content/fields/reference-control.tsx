'use client';

import { PlusIcon } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Controller } from 'react-hook-form';
import { toast } from 'sonner';

import { MediaPicker } from '@/admin/components/media/media-picker';
import { Button } from '@/admin/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/admin/ui/dialog';
import { Input } from '@/admin/ui/input';
import { Textarea } from '@/admin/ui/textarea';
import {
  addReferenceItemAction,
  listReferenceChoicesAction,
  type ReferenceChoices,
  type ReferenceOption,
} from '@/core/content/reference-actions';
import {
  FieldKind,
  type ImageValue,
  type ReferenceField,
  type ScalarField,
} from '@/core/content/fields';

import { useEditor } from '../editor-context';
import { FieldShell } from './field-shell';
import { SELECT_CLASS } from './link-target-picker';
import { controlId, type FieldControlProps } from './types';

/** One input of the "Add new" form. */
function NewItemInput({
  id,
  name,
  field,
  value,
  errors,
  onChange,
}: {
  id: string;
  name: string;
  field: ScalarField;
  value: unknown;
  errors: readonly string[];
  onChange: (value: unknown) => void;
}) {
  const { media, addMedia } = useEditor();
  const label = field.label || name;
  const errorText = errors.length > 0 ? errors.join(' ') : null;
  let control = null;
  if (field.kind === FieldKind.Image) {
    const image = (value as ImageValue | undefined) ?? { mediaId: null, alt: '' };
    control = (
      <div className="flex flex-col gap-2">
        <MediaPicker
          id={id}
          label={label}
          mediaId={image.mediaId}
          preview={image.mediaId ? media[image.mediaId] : undefined}
          onChange={(mediaId) => onChange({ ...image, mediaId })}
          onUploaded={addMedia}
        />
        <label htmlFor={`${id}-alt`} className="text-xs text-muted-foreground">
          What the picture shows (for screen readers)
        </label>
        <Input
          id={`${id}-alt`}
          value={image.alt}
          onChange={(event) => onChange({ ...image, alt: event.target.value })}
        />
      </div>
    );
  } else if (field.kind === FieldKind.Textarea) {
    control = (
      <Textarea
        id={id}
        rows={3}
        value={String(value ?? '')}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  } else {
    control = (
      <Input
        id={id}
        type={field.kind === FieldKind.Email ? 'email' : 'text'}
        value={String(value ?? '')}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {field.required ? <span className="text-destructive"> *</span> : null}
      </label>
      {control}
      {field.help ? <p className="text-xs text-muted-foreground">{field.help}</p> : null}
      {errorText ? <p className="text-xs text-destructive">{errorText}</p> : null}
    </div>
  );
}

function AddDialog({
  field,
  choices,
  onClose,
  onAdded,
}: {
  field: ReferenceField;
  choices: ReferenceChoices;
  onClose: () => void;
  onAdded: (option: ReferenceOption) => void;
}) {
  const baseId = useId();
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(Object.entries(choices.itemFields).map(([key, f]) => [key, f.defaultValue])),
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setErrors({});
    const result = await addReferenceItemAction({ source: field.source, values });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      return;
    }
    toast.success('Added.');
    onAdded(result.data);
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add new</DialogTitle>
          <DialogDescription>
            It is saved to the list right away, so you can pick it in other places too.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {Object.entries(choices.itemFields).map(([key, child]) => (
            <NewItemInput
              key={key}
              id={`${baseId}-${key}`}
              name={key}
              field={child}
              value={values[key]}
              errors={errors[key] ?? []}
              onChange={(next) => setValues((current) => ({ ...current, [key]: next }))}
            />
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Adding…' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Dropdown of the items of a list kept in a global, with "+ Add new" for the missing one. */
export function ReferenceControl({
  name,
  field,
  label,
  contentPath,
}: FieldControlProps<ReferenceField>) {
  const { readOnly } = useEditor();
  const id = controlId(name);
  const [choices, setChoices] = useState<ReferenceChoices | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    void listReferenceChoicesAction(field.source).then((result) => {
      if (!alive) return;
      if (result.ok) setChoices(result.data);
      else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [field.source]);

  return (
    <FieldShell
      id={id}
      name={name}
      label={label}
      help={field.help}
      required={field.required}
      shared={!field.localized}
      contentPath={contentPath}
    >
      <Controller
        name={name}
        render={({ field: control }) => {
          const value = String(control.value ?? '');
          const options = choices?.options ?? [];
          const known = options.some((option) => option.key === value);
          return (
            <div className="flex flex-wrap items-center gap-2">
              <select
                id={id}
                className={`${SELECT_CLASS} max-w-72`}
                value={value}
                disabled={readOnly || !choices}
                onChange={(event) => control.onChange(event.target.value)}
                onBlur={control.onBlur}
              >
                <option value="">
                  {failed ? 'Could not load the list' : choices ? 'Choose…' : 'Loading…'}
                </option>
                {value && choices && !known ? (
                  <option value={value}>(removed item: {value})</option>
                ) : null}
                {options.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
              {readOnly || !choices ? null : (
                <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}>
                  <PlusIcon /> Add new
                </Button>
              )}
              {adding && choices ? (
                <AddDialog
                  field={field}
                  choices={choices}
                  onClose={() => setAdding(false)}
                  onAdded={(option) => {
                    setChoices({ ...choices, options: [...choices.options, option] });
                    control.onChange(option.key);
                    setAdding(false);
                  }}
                />
              ) : null}
            </div>
          );
        }}
      />
    </FieldShell>
  );
}
