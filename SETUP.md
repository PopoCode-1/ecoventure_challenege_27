# Penn EcoVenture Challenge application form: setup

Takes about 10 minutes. You need a Google account and a Vercel account.

## 1. Google Sheet and backend

1. Create a new Google Sheet, for example "EcoVenture Challenge Applications".
2. In the Sheet, open Extensions > Apps Script. Delete the starter code, paste in everything from `apps-script/Code.gs`, and save.
3. Pick `setup` in the function dropdown and click Run. Approve the permissions when Google asks. (Google may say the app isn't verified; click Advanced and then "Go to ... (unsafe)". This is normal for your own script.)
   This step creates an "Applications" tab with headers and a Drive folder called "EcoVenture Challenge - PDF submissions".
4. Click Deploy > New deployment. Under "Select type", choose Web app. Set Execute as: Me, and Who has access: Anyone. Click Deploy, then copy the Web app URL, which ends in `/exec`.

## 2. Connect the form

Open `index.html` and replace `PASTE_YOUR_APPS_SCRIPT_URL_HERE` with the `/exec` URL.

## 3. Host on Vercel

Option A, the Vercel CLI: run `npm i -g vercel` in this folder, then `vercel --prod`.

Option B, GitHub: push this folder to a GitHub repo. In Vercel, choose Add New > Project, import the repo, and click Deploy. The default settings are fine because it's a static site.

## Each application creates

- One row in the "Applications" tab with: time, reference (EVC-0001...), project name, high school or college, school, team size, then the name, email and phone for each member, the PDF link and the original file name.
- One PDF in the Drive folder, named `EVC-0001 - Project - School.pdf`. It is private to you, so share the folder with your organizing team.

## Changing it later

- Maximum team size: change `MAX_MEMBERS` in both `index.html` and `Code.gs`.
- PDF size limit: change `MAX_MB` in `index.html` and `MAX_BYTES` in `Code.gs`.
- After you edit `Code.gs`, go to Deploy > Manage deployments > Edit, choose New version, and click Deploy. Doing it this way keeps the same URL.
