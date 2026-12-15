/** Every collection uses the same base options. */
export const schemaOptions = { timestamps: true, strict: true, versionKey: '__v' } as const;

/** Money is stored as whole kobo or cents. */
export const minorAmount = {
  type: Number,
  required: true,
  min: 0,
  validate: { validator: Number.isInteger, message: 'Amounts must be whole minor units' },
} as const;

export const DAY_SECONDS = 24 * 60 * 60;
