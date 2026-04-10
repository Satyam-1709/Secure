import { Request, Response, NextFunction } from 'express';
import { z, AnyZodObject } from 'zod';

// Middleware to validate req.body against a Zod schema
export const validate = (schema: AnyZodObject) => 
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync(req.body);
      return next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: error.errors.map(e => e.message).join(', ') 
        });
      }
      return res.status(400).json({ error: 'Invalid input' });
    }
};

// Define schemas for authentication
export const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(30, "Username too long"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required")
});
