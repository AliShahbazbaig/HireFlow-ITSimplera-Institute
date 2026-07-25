export function verifyEmailTemplate(vars: { otp: string }) {
  return {
    subject: 'Verify Your Email',
    html: `<p>Your verification code is: <b>${vars.otp}</b>. It expires in 10 minutes.</p>`,
  };
}

export function welcomeTemplate(vars: { name: string }) {
  return {
    subject: 'Welcome to HireFlow',
    html: `<p>Hi ${vars.name},</p><p>Your email is verified and your HireFlow account is ready to go. Good luck with your search!</p>`,
  };
}

export function applicationReceivedTemplate(vars: {jobTitle: string;applicantName: string;}) {
  return {
    subject: `New Application: ${vars.jobTitle}`,
    html: `<p>You've received a new application from <b>${vars.applicantName}</b> for the position of <b>${vars.jobTitle}</b>.</p><p>Log in to HireFlow to review it.</p>`,
  };
}

export function applicationStatusTemplate(vars: {jobTitle: string;status: string;}) {
  return {
    subject: `Application Update: ${vars.jobTitle}`,
    html: `<p>Your application for <b>${vars.jobTitle}</b> has been updated to: <b>${vars.status}</b>.</p>`,
  };
}