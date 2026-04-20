// openclaw.config.js - OpenClaw Configuration
//
// This tells OpenClaw where to find skills and how to configure them

module.exports = {
  // Skills to load
  skills: ["./openclaw-skill.js"],

  // Memory configuration
  memory: {
    userProfile: true,  // Remember user preferences across sessions
    sessionTimeout: 3600000  // 1 hour in milliseconds
  },

  // Optional: Webhook configuration for WhatsApp
  webhook: {
    enabled: true,
    path: '/webhook/whatsapp'
  },

  // Optional: Logging
  logging: {
    level: 'info',  // debug, info, warn, error
    format: 'json'
  },

  // Optional: Rate limiting to avoid API overuse
  rateLimiting: {
    enabled: true,
    maxRequestsPerUser: 10,  // Max requests per hour per user
    windowMs: 3600000  // 1 hour
  }
};
