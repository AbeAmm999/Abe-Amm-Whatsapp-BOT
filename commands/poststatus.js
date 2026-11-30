'use strict';

// Compatibility alias for the existing status-posting command.
module.exports = async function postStatus(ctx) {
  const handler = require('./tostatus');
  return handler({ ...ctx, command: ctx.command || 'poststatus' });
};
