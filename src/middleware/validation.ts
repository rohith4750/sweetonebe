import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';

export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!validations || !Array.isArray(validations)) {
      res.status(500).json({ error: 'Validation middleware misconfigured: validations array is required' });
      return;
    }

    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    next();
  };
};

// Re-export validation arrays from validators
export {
  loginValidation,
  userValidation,
  rawMaterialValidation,
  recipeValidation,
  productionValidation,
  distributionValidation,
  orderValidation,
  returnValidation,
  branchValidation,
  finishedGoodsValidation,
  quickBillValidation,
} from '../utils/validators';

