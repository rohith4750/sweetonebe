import { body } from 'express-validator';

export const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

export const userValidation = [
  body('name').notEmpty().trim().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['super_admin', 'kitchen_admin', 'transport_admin', 'branch_admin', 'user'])
    .withMessage('Invalid role'),
  body('branch_id')
    .optional({ nullable: true, checkFalsy: false })
    .custom((value) => {
      // If branch_id is null or undefined, allow it (especially for transport_admin)
      if (value === null || value === undefined) {
        return true;
      }
      // If branch_id is provided, it must be an integer
      const numValue = Number(value);
      if (!Number.isInteger(numValue)) {
        throw new Error('Branch ID must be an integer');
      }
      return true;
    }),
  body('phone')
    .optional({ nullable: true, checkFalsy: false })
    .isString()
    .trim()
    .withMessage('Phone must be a string')
    .custom((value) => {
      // If phone is null or undefined, allow it (optional field)
      if (value === null || value === undefined || value === '') {
        return true;
      }
      // If phone is provided, validate format (should start with + or be digits)
      const phoneRegex = /^\+?[1-9]\d{9,14}$/;
      if (!phoneRegex.test(value.replace(/[\s-()]/g, ''))) {
        throw new Error('Phone number must be in international format (e.g., +919876543210 or 9876543210)');
      }
      return true;
    }),
];

export const rawMaterialValidation = [
  body('name').notEmpty().trim().withMessage('Name is required'),
  body('unit').notEmpty().trim().withMessage('Unit is required'),
  body('current_stock').isFloat({ min: 0 }).withMessage('Current stock must be a positive number'),
  body('reorder_level').isFloat({ min: 0 }).withMessage('Reorder level must be a positive number'),
  body('price_per_unit').isFloat({ min: 0 }).withMessage('Price per unit must be a positive number'),
];

export const recipeValidation = [
  body('sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('material_id').isInt().withMessage('Material ID must be an integer'),
  body('quantity_required').isFloat({ min: 0 }).withMessage('Quantity required must be a positive number'),
];

export const productionValidation = [
  body('sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('quantity_produced').isFloat({ min: 0 }).withMessage('Quantity produced must be a positive number'),
  body('production_date').isISO8601().withMessage('Valid production date is required'),
  body('wastage').optional().isFloat({ min: 0 }).withMessage('Wastage must be a positive number'),
];

export const distributionValidation = [
  body('sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('to_branch').isInt().withMessage('Branch ID must be an integer'),
  body('quantity_sent').isFloat({ min: 0 }).withMessage('Quantity sent must be a positive number'),
  body('date').isISO8601().withMessage('Valid date is required'),
];

export const orderValidation = [
  body('branch_id').isInt().withMessage('Branch ID must be an integer'),
  body('customer_name').notEmpty().trim().withMessage('Customer name is required'),
  body('customer_phone').optional().isString().trim().withMessage('Customer phone must be a string'),
  body('customer_location').optional().isString().trim().withMessage('Customer location must be a string'),
  body('status').isIn(['pending', 'processing', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('items.*.quantity').isFloat({ min: 0 }).withMessage('Quantity must be a positive number'),
];

export const returnValidation = [
  body('branch_id').isInt().withMessage('Branch ID must be an integer'),
  body('sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('quantity').isFloat({ min: 0 }).withMessage('Quantity must be a positive number'),
  body('reason').notEmpty().trim().withMessage('Reason is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
];

export const branchValidation = [
  body('name').notEmpty().trim().withMessage('Name is required'),
  body('address').notEmpty().trim().withMessage('Address is required'),
  body('phone').optional().isString().trim(),
  body('status')
    .optional()
    .isIn(['active', 'inactive'])
    .withMessage('Status must be either "active" or "inactive"'),
];

export const finishedGoodsValidation = [
  body('name').notEmpty().trim().withMessage('Name is required'),
  body('unit_price').isFloat({ min: 0 }).withMessage('Unit price must be a positive number'),
  body('current_stock').isFloat({ min: 0 }).withMessage('Current stock must be a positive number'),
  body('reorder_level').isFloat({ min: 0 }).withMessage('Reorder level must be a positive number'),
];

export const quickBillValidation = [
  body('customer_name').optional().trim().isString().withMessage('Customer name must be a string'),
  body('customer_phone').optional().isString().trim().withMessage('Customer phone must be a string'),
  body('customer_location').optional().isString().trim().withMessage('Customer location must be a string'),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.sweet_id').isInt().withMessage('Sweet ID must be an integer'),
  body('items.*.quantity').isFloat({ min: 0.01 }).withMessage('Quantity must be a positive number'),
];

