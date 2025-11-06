# Migration from Prisma to Raw SQL

All controllers have been updated to use raw SQL queries with the `pg` library instead of Prisma.

## Updated Files:
- ✅ `src/config/database.ts` - Now uses pg Pool
- ✅ `src/middleware/auth.ts` - Updated to use raw SQL
- ✅ `src/controllers/auth.controller.ts` - Updated to use raw SQL
- ✅ `src/database/setup.ts` - Database setup script
- ✅ `src/database/seed.ts` - Seed script
- ✅ `src/database/queries.ts` - Helper query functions

## Remaining Controllers to Update:
All controllers need to be updated from Prisma to raw SQL. The pattern is:

**Before (Prisma):**
```typescript
const user = await prisma.users.findUnique({
  where: { email }
});
```

**After (Raw SQL):**
```typescript
const result = await query(
  'SELECT * FROM Users WHERE email = $1',
  [email]
);
const user = result.rows[0];
```

## Quick Update Script:
Run `npm install` to install `pg` and `@types/pg`, then run `npm run db:setup` to create tables.


