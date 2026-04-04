const { ForbiddenError } = require('../utils/errors');
const auditService = require('../services/audit.service');

const permissions = {
  viewer: ['read:records', 'read:summaries'],
  analyst: ['read:records', 'read:summaries'],
  admin: [
    'read:records',
    'read:summaries',
    'create:records',
    'update:records',
    'delete:records',
    'read:users',
    'manage:users'
  ]
};

const authorize = (...requiredPermissions) => {
  return async (req, res, next) => {
    const userPermissions = permissions[req.user.role_name] || [];
    const hasAllPermissions = requiredPermissions.every((permission) =>
      userPermissions.includes(permission)
    );

    if (!hasAllPermissions) {
      try {
        await auditService.logAction({
          userId: req.user?.id || null,
          action: 'PERMISSION_DENIED',
          entity: 'rbac',
          entityId: null,
          oldValue: null,
          newValue: {
            role: req.user?.role_name,
            requiredPermissions,
            path: req.originalUrl,
            method: req.method
          },
          ip: req.ip
        });
      } catch (error) {
        // Authorization result should not depend on audit persistence.
      }

      throw new ForbiddenError(
        `Access denied. Required: ${requiredPermissions.join(', ')}`
      );
    }

    next();
  };
};

module.exports = {
  authorize,
  permissions
};