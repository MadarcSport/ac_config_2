# Supabase quote drafts

The development build defaults to Ac-Saas Dev using a publishable key. Set both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to point to a different project and apply the migration there.

In Supabase Authentication → Users, provision a test seller with an email and password. Sign in through the app’s **Sign in to save quotes** panel. The app keeps the access token in memory, so a page reload requires signing in again.

Use **Save draft** from any tab to store the shared Info and Configuration state. Use **Open draft** to restore it and **Save as new draft** to copy it. Opening a draft replaces the current form state, so save any changes first.

Complete the quote prerequisites in Export and use **Save quote & print PDF**. Choose **Save as PDF** in the browser print dialog. Supabase stores the quote data and the latest exported proposal snapshot. The PDF file stays on the device. The existing browser-local draft and JSON export still work.

Database policies isolate each seller's rows. Company-level sharing and issued quote version history are outside this development workflow.
