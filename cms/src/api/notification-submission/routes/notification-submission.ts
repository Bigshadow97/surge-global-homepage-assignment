export default {
  routes: [{
    method: 'POST', path: '/notification-submissions', handler: 'notification-submission.create',
    config: { auth: false, policies: ['api::notification-submission.server-only'] },
  }],
};
