const sql = require('../config/db');

const createAuditLog = async ({ userId, action, entity, entityId, oldValue, newValue, ip }) => {
  const [log] = await sql`
    INSERT INTO audit_logs (user_id, action, entity, entity_id, old_value, new_value, ip_address)
    VALUES (
      ${userId || null},
      ${action},
      ${entity},
      ${entityId || null},
      ${oldValue ? sql.json(oldValue) : null},
      ${newValue ? sql.json(newValue) : null},
      ${ip || null}
    )
    RETURNING id, user_id, action, entity, entity_id, old_value, new_value, ip_address, created_at
  `;

  return log;
};

const listAuditLogs = async ({ entity, from, to, page = 1, limit = 20 }) => {
  const offset = (page - 1) * limit;

  const rows = await sql`
    SELECT
      al.id,
      al.user_id,
      u.name AS user_name,
      al.action,
      al.entity,
      al.entity_id,
      al.old_value,
      al.new_value,
      al.ip_address,
      al.created_at
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.user_id
    WHERE 1 = 1
      ${entity ? sql`AND al.entity = ${entity}` : sql``}
      ${from ? sql`AND al.created_at >= ${from}::date` : sql``}
      ${to ? sql`AND al.created_at < (${to}::date + INTERVAL '1 day')` : sql``}
    ORDER BY al.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;

  const [countResult] = await sql`
    SELECT COUNT(*) AS total
    FROM audit_logs al
    WHERE 1 = 1
      ${entity ? sql`AND al.entity = ${entity}` : sql``}
      ${from ? sql`AND al.created_at >= ${from}::date` : sql``}
      ${to ? sql`AND al.created_at < (${to}::date + INTERVAL '1 day')` : sql``}
  `;

  const total = Number(countResult?.total || 0);

  return {
    rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
};

module.exports = {
  createAuditLog,
  listAuditLogs
};
