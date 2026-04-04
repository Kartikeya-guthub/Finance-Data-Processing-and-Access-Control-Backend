const swaggerUi = require('swagger-ui-express');

const openApiSpec = {
	openapi: '3.0.3',
	info: {
		title: 'Finance Data Processing and Access Control API',
		version: '1.0.0',
		description: 'API documentation for the finance backend project.'
	},
	servers: [
		{ url: 'http://localhost:3000', description: 'Local development' },
		{ url: 'https://finance-data-backend-ttrz.onrender.com', description: 'Render production' }
	],
	components: {
		securitySchemes: {
			bearerAuth: {
				type: 'http',
				scheme: 'bearer',
				bearerFormat: 'JWT'
			}
		}
	},
	paths: {
		'/health': {
			get: {
				summary: 'Health check',
				responses: {
					'200': {
						description: 'Service is healthy'
					}
				}
			}
		},
		'/api/auth/register': {
			post: {
				summary: 'Register a viewer user',
				requestBody: {
					required: true,
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['name', 'email', 'password'],
								properties: {
									name: { type: 'string', example: 'Jane Doe' },
									email: { type: 'string', example: 'jane@example.com' },
									password: { type: 'string', example: 'StrongPass123' }
								}
							}
						}
					}
				},
				responses: {
					'201': { description: 'Registered successfully' },
					'409': { description: 'Email already in use' }
				}
			}
		},
		'/api/auth/login': {
			post: {
				summary: 'Login and receive JWT',
				requestBody: {
					required: true,
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['email', 'password'],
								properties: {
									email: { type: 'string', example: 'admin@finance.com' },
									password: { type: 'string', example: 'Admin@123' }
								}
							}
						}
					}
				},
				responses: {
					'200': { description: 'Logged in successfully' },
					'401': { description: 'Invalid credentials' }
				}
			}
		},
		'/api/records': {
			get: {
				summary: 'List records (auth required)',
				security: [{ bearerAuth: [] }],
				responses: {
					'200': { description: 'Records retrieved successfully' },
					'401': { description: 'No token provided or invalid token' }
				}
			},
			post: {
				summary: 'Create a record (admin only)',
				security: [{ bearerAuth: [] }],
				responses: {
					'201': { description: 'Record created successfully' },
					'403': { description: 'Access denied' }
				}
			}
		},
		'/api/dashboard/summary': {
			get: {
				summary: 'Get dashboard summary',
				security: [{ bearerAuth: [] }],
				responses: {
					'200': { description: 'Dashboard summary retrieved successfully' },
					'401': { description: 'No token provided or invalid token' }
				}
			}
		}
	}
};

const serveSwagger = [swaggerUi.serve, swaggerUi.setup(openApiSpec)];

module.exports = {
	openApiSpec,
	serveSwagger
};