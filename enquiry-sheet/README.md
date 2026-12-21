# See every chatbot enquiry in a Google Sheet

Every conversation on the website chatbot is saved as **one row** in a Google Sheet,
and you get an **email** for each new chat (and again when a visitor types their phone number or email).
Visitors don't fill in any form: they just chat.

## One-time setup (about 5 minutes)

1. Open https://sheets.google.com with the Google account that should receive enquiries,
   and create a blank sheet. Name it **Swift Chat Enquiries**.
2. In the sheet: **Extensions → Apps Script**.
3. Delete the code that is there, then paste the whole content of [`Code.gs`](Code.gs). Press **Save** (💾).
4. Click **Deploy → New deployment**.
   - Click the ⚙️ next to "Select type" → **Web app**
   - Description: `chatbot`
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, then **Authorize access** and allow it.
     (Google shows "Google hasn't verified this app": click **Advanced → Go to … (unsafe)**. It's your own script.)
5. Copy the **Web app URL** (it ends in `/exec`).
6. Open `js/chatbot.js` in the website and paste it:

   ```js
   saveEndpoint: 'https://script.google.com/macros/s/XXXXXXXX/exec',
   ```

7. Commit and push the website. Open your site, chat with the bot, close the chat:
   a row appears in the **Chat Enquiries** tab within a few seconds.

## What you see in the sheet

| Column | Meaning |
|---|---|
| Chat ID | One ID per visitor conversation |
| Started / Last message | Date and time |
| Name | The bot asks "May I know your name?" |
| Mobile | The bot asks for it (also picked up if typed anywhere in the chat) |
| Purpose of enquiry | The bot asks, with buttons: HMS, LIS, machine interfacing, custom software, support, other |
| Email | Picked out automatically if the visitor typed one |
| Visitor messages | How many messages the visitor sent |
| First question | What they asked first |
| Page / Device | Where they chatted from, mobile or desktop |
| Conversation | The full chat |
| Status | Starts as **New**. Change it yourself (Called, Demo booked, Closed…): the bot never overwrites it |

## When is a chat saved?

When the visitor closes the chat, leaves the page, shares a phone/email, or stops typing for 20 seconds.
If they keep chatting later, the same row is updated.

## Changing things later

- Email address for notifications: `NOTIFY_EMAIL` at the top of `Code.gs`.
- After editing `Code.gs`: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**
  (the URL stays the same).
