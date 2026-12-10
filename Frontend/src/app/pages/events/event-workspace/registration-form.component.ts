import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EventItem, FormFieldConfig, FormFieldType } from '../../../core/models/event.models';
import { EventService } from '../../../core/services/event.service';
import { extractApiErrorMessage } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './registration-form.component.html',
  styleUrl: './registration-form.component.css',
})
export class RegistrationFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);

  @Input({ required: true }) event!: EventItem;

  readonly isSaving = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldTypes: FormFieldType[] = ['text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date'];
  readonly presets: { label: string; type: FormFieldType }[] = [
    { label: 'College/University', type: 'text' },
    { label: 'Course/Branch', type: 'text' },
    { label: 'Year of Study', type: 'dropdown' },
    { label: 'Company', type: 'text' },
    { label: 'Designation', type: 'text' },
    { label: 'Age', type: 'number' },
    { label: 'Gender', type: 'radio' },
    { label: 'Address', type: 'textarea' },
  ];

  form = this.fb.group({ fields: this.fb.array<FormGroup>([]) });
  private initializedForEventId: number | null = null;

  get fields(): FormArray<FormGroup> {
    return this.form.get('fields') as FormArray<FormGroup>;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['event'] && this.event && this.initializedForEventId !== this.event.id) {
      this.initializedForEventId = this.event.id;
      this.loadFields();
    }
  }

  private loadFields(): void {
    let saved: FormFieldConfig[] = [];
    if (this.event.formFieldsJson) {
      try {
        const parsed = JSON.parse(this.event.formFieldsJson);
        if (Array.isArray(parsed)) saved = parsed;
      } catch {
        saved = [];
      }
    }

    this.fields.clear();
    if (saved.length) {
      saved.forEach((field) => this.fields.push(this.createField(field)));
    } else {
      this.fields.push(this.createField({ id: this.makeId('full-name'), label: 'Full Name', type: 'text', required: true, placeholder: 'Enter full name', options: [] }));
      this.fields.push(this.createField({ id: this.makeId('email'), label: 'Email', type: 'email', required: true, placeholder: 'name@example.com', options: [] }));
      this.fields.push(this.createField({ id: this.makeId('phone'), label: 'Phone', type: 'phone', required: false, placeholder: 'Enter phone number', options: [] }));
    }
  }

  private createField(field: Partial<FormFieldConfig>): FormGroup {
    const options = this.fb.array(field.options?.map((option) => this.fb.control(option, Validators.required)) ?? []);
    return this.fb.group({
      id: [field.id ?? this.makeId(field.label ?? 'field')],
      label: [field.label ?? '', Validators.required],
      type: [field.type ?? 'text'],
      required: [field.required ?? false],
      placeholder: [field.placeholder ?? ''],
      options,
    });
  }

  private makeId(label: string): string {
    return `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Math.random().toString(36).slice(2, 8)}`;
  }

  fieldAt(index: number): FormGroup {
    return this.fields.at(index);
  }

  optionArray(fieldIndex: number): FormArray {
    return this.fieldAt(fieldIndex).get('options') as FormArray;
  }

  hasChoiceOptions(fieldIndex: number): boolean {
    const type = this.fieldAt(fieldIndex).get('type')?.value as FormFieldType;
    return type === 'dropdown' || type === 'radio' || type === 'checkbox';
  }

  addPreset(preset: { label: string; type: FormFieldType }): void {
    this.fields.push(this.createField({
      id: this.makeId(preset.label),
      label: preset.label,
      type: preset.type,
      required: false,
      placeholder: '',
      options: preset.type === 'radio' ? ['Male', 'Female', 'Other'] : preset.type === 'dropdown' ? ['First Year', 'Second Year', 'Third Year', 'Final Year'] : [],
    }));
  }

  addCustomField(): void {
    this.fields.push(this.createField({ id: this.makeId('custom'), label: 'Custom Field', type: 'text', required: false, placeholder: '', options: [] }));
  }

  removeField(index: number): void {
    this.fields.removeAt(index);
  }

  moveUp(index: number): void {
    if (index > 0) this.swapFields(index, index - 1);
  }

  moveDown(index: number): void {
    if (index < this.fields.length - 1) this.swapFields(index, index + 1);
  }

  private swapFields(from: number, to: number): void {
    const field = this.fields.at(from);
    this.fields.removeAt(from);
    this.fields.insert(to, field);
  }

  addOption(fieldIndex: number): void {
    this.optionArray(fieldIndex).push(this.fb.control('', Validators.required));
  }

  removeOption(fieldIndex: number, optionIndex: number): void {
    this.optionArray(fieldIndex).removeAt(optionIndex);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const fields: FormFieldConfig[] = this.fields.controls.map((control) => {
      const value = control.value as FormFieldConfig;
      return {
        id: value.id,
        label: value.label.trim(),
        type: value.type,
        required: value.required,
        placeholder: value.placeholder?.trim() || null,
        options: this.hasChoiceOptions(this.fields.controls.indexOf(control))
          ? (value.options as unknown as string[]).map((option) => String(option).trim()).filter(Boolean)
          : [],
      };
    });

    this.isSaving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.eventService.saveFormFields(this.event.id, fields).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Registration form fields saved successfully.');
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to save registration form fields.'));
      },
    });
  }
}
