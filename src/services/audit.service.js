const { z } = require('zod');
const auditRepository = require('../repositories/audit.repository');
const { ValidationError } = require('../utils/errors');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const logActionSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  action: z.string().trim().min(1).max(100),
  entity: z.string().trim().min(1).max(100),
  entityId: z.string().uuid().optional().nullable(),
  oldValue: z.any().optional(),
  newValue: z.any().optional(),
  ip: z.string().trim().max(45).optional().nullable()
});

const listAuditLogsSchema = z
  .object({
    entity: z.string().trim().min(1).max(100).optional(),
    from: z.string().regex(dateRegex, 'from must be in YYYY-MM-DD format').optional(),
    to: z.string().regex(dateRegex, 'to must be in YYYY-MM-DD format').optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20)
  })
  .refine(
    (payload) => {
      if (!payload.from || !payload.to) {
        return true;
      }
      return payload.from <= payload.to;
    },
    {
      message: 'from must be less than or equal to to',
      path: ['from']
    }
  );

const validateOrThrow = (schema, input, message) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
    throw new ValidationError(issues || message);
  }
  return parsed.data;
};

const logAction = async (payload) => {
  const validated = validateOrThrow(logActionSchema, payload, 'Invalid audit payload');

  return auditRepository.createAuditLog({
    userId: validated.userId || null,
    action: validated.action,
    entity: validated.entity,
    entityId: validated.entityId || null,
    oldValue: validated.oldValue,
    newValue: validated.newValue,
    ip: validated.ip || null
  });
};

const listAuditLogs = async (query) => {
  const validated = validateOrThrow(listAuditLogsSchema, query, 'Invalid audit log filters');
  const result = await auditRepository.listAuditLogs(validated);

  return {
    data: result.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      entity: row.entity,
      entityId: row.entity_id,
      oldValue: row.old_value,
      newValue: row.new_value,
      ipAddress: row.ip_address,
      createdAt: row.created_at
    })),
    metadata: {
      total: result.pagination.total,
      page: result.pagination.page,
      limit: result.pagination.limit,
      pages: result.pagination.totalPages
    }
  };
};

module.exports = {
  logAction,
  listAuditLogs
};
