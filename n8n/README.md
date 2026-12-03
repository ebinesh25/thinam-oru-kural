# Daily Instagram workflow

Import `thinam-oru-kural-daily-instagram.json` into n8n.

The workflow runs at 8:00 PM in `Asia/Kolkata` and also checks for missed posts when the n8n instance starts. It posts due Kural numbers in order, starting at 1, and catches up one number at a time until it reaches the current day. Before publishing, it checks the latest 100 Instagram media captions for the Kural marker to avoid re-posting something already posted manually. Tamil and English posters are uploaded as one carousel with the API's `description` as its caption.

## Required environment variables

Set these in the n8n server/container environment before activating the workflow:

```env
POSTER_API_KEY=the-key-for-kural.ebinesh.in
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_UPLOAD_PRESET=your-unsigned-image-upload-preset
INSTAGRAM_USER_ID=your-instagram-professional-account-id
INSTAGRAM_ACCESS_TOKEN=your-meta-user-access-token
```

Enable unsigned image uploads on the Cloudinary upload preset. The poster API returns base64 data URLs, while Instagram's publishing API needs publicly fetchable image URLs; Cloudinary provides those URLs to Instagram.

The Instagram account must be a professional (Business or Creator) account with Meta API content publishing enabled. The workflow currently uses the Facebook Login Graph API route (`graph.facebook.com`); this requires the Instagram account to be linked to a Facebook Page and the access token to have the Instagram publishing permissions. The Meta app must be able to publish for the account.

## Sequence and downtime behavior

The first production run initializes Kural 1 as the sequence start. Each calendar day after that makes the next Kural due. n8n workflow static data stores the next number only after Instagram reports a successful publish. If n8n is off, its startup trigger works through overdue numbers in order. Keep n8n's database/storage persistent across restarts; for Docker, persist `/home/node/.n8n`. If workflow static data is reset or the instance is migrated without its database, sequence progress is lost.

The starter workflow is inactive after import. Fill the environment values, confirm your n8n deployment permits `$env` access in node expressions, then activate/publish the workflow. For a dry run, use a test Instagram account and set the poster endpoint to return that account's test content before enabling the production account.

The image upload uses an unsigned Cloudinary preset, so anyone who learns that preset name may be able to upload to that preset. Restrict the preset's allowed formats and size in Cloudinary. Do not place the Instagram token or poster API key in a shared workflow export.
