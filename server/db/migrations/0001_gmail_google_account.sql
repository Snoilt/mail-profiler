-- Gmail profiles now use the device's Google account (sign-in with Google) instead of IMAP with an app password.
UPDATE `profile` SET `mail_type` = 'google', `imap_host` = NULL, `smtp_host` = NULL
WHERE `mail_type` = 'imap'
  AND (lower(`imap_host`) LIKE '%gmail.com' OR lower(`imap_host`) LIKE '%googlemail.com'
    OR lower(`smtp_host`) LIKE '%gmail.com' OR lower(`smtp_host`) LIKE '%googlemail.com');
