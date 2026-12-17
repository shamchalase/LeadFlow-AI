import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'LeadFlow AI CRM API',
      version: '1.0.0',
      description:
        'Multi-tenant AI-Powered CRM & Lead Management SaaS REST API documentation.',
    },
    servers: [
      {
        url: `${env.appUrl}/api/v1`,
        description: 'Primary API server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/modules/**/*.routes.ts', './src/app.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
