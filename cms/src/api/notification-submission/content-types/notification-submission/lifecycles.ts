type EmailEvent = { params: { data: { email?: string } } };

function normalizeEmail(event: EmailEvent) {
  if (typeof event.params.data.email === 'string') {
    event.params.data.email = event.params.data.email.trim().toLowerCase();
  }
}

export default { beforeCreate: normalizeEmail, beforeUpdate: normalizeEmail };
