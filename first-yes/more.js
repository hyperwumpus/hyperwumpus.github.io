// The launch ladder, the company jobs, and what counts as proof for each stage.

// Each rung: id, title, what it means, what usually does it, how to check, prompt for an AI helper.
const LADDER = [
  ['works', 'It does one job', 'One person can start, finish the job and get a result, even if it only runs on your computer.', 'Any AI coding tool, or a spreadsheet and you',
    'Do the job three times in a row with different inputs. It works every time.',
    'Test the main job of this app from start to finish with three different inputs, including a messy one. Tell me exactly what you did and what happened. Fix what failed, then test again.'],
  ['live', 'It’s on a web address', 'Someone else can open it on their own phone. Your code sits in one place, a host runs it, and a domain points to it.', 'GitHub for the code. Cloudflare, Netlify or Vercel to run it. A free address from the host is fine for now',
    'Text the link to a friend. It opens on their phone without your laptop on.',
    'Help me put this app online. Tell me which host fits and why, whether its free plan allows a product I sell, and what it costs after that. Then go one step at a time and wait for me after each.'],
  ['remembers', 'It remembers', 'If they close it and come back tomorrow, their work is still there. Skip this rung if your app has nothing to remember, and tick it.', 'A database such as Supabase, Firebase or Cloudflare D1',
    'Save something, close the browser, open it on another device. It’s there.',
    'List what this app must remember for each customer, and nothing extra. Suggest the simplest way to store it, explain the choice in plain words, and add a way to delete it.'],
  ['private', 'Each person sees only their own things', 'Customers sign in, and no one can open someone else’s records. Secret keys stay on the server.', 'The sign-in that comes with your database, or a sign-in service',
    'Make two accounts. Try to open the first one’s page while signed in as the second. It refuses.',
    'Check this project for safety. List every secret key and where it’s stored. Create two test accounts and try to open one’s data from the other. Show me the results before changing anything.'],
  ['stranger', 'A stranger finished without your help', 'Someone who isn’t your friend did the whole job while you stayed quiet. This finds more problems than a week of your own testing.', 'You, a chair and a notebook',
    'Watch one person use it. Don’t explain anything. Write down where they stopped.',
    'Here are my notes from watching someone use the app: [paste]. List where they got stuck, the likely reason, and the smallest fix for each. Put the fixes in order.'],
  ['paid', 'It takes real money', 'A customer can pay, the app opens for them, and a refund closes it again. Your server checks the payment itself instead of trusting the browser.', 'Stripe or a similar service, in test mode first',
    'Buy it in test mode, use it, refund it. Then make one real purchase yourself and refund that too.',
    'Add payment to this app in test mode. The server must confirm each payment with the payment company before unlocking anything. Test: a good card, a declined card, a refund, and someone who closes the page halfway. Keep keys out of the code and tell me where to paste them.'],
  ['cared', 'Someone looks after it', 'You’d hear if it broke, you can get the data back, customers can reach you, and you know what each one costs you.', 'An uptime alert, a tested backup, a support email, a privacy page and simple terms',
    'Turn it off for ten minutes. You get the alert.',
    'This app now has paying customers. Make a short checklist for: an alert when it’s down, a backup I’ve actually restored, a support address, a privacy page that matches what we store, and my real monthly cost per customer. Do the first one with me now.']
];

// What each stage needs before the app calls it proved. Reading lessons never counts.
// Each returns [have, need, what it is, page to open].
const PROOF = {
  find: x => [x.reached(3), 5, 'people talked to', 'people'],
  yes: x => [x.reached(5), 1, 'person paid you', 'people'],
  build: x => x.type === 'saas' ? [x.rung('stranger'), 1, 'stranger finished without help', 'launch'] : [x.reached(5), 3, 'people paid you', 'people'],
  official: x => [x.wrote('separate-money') + x.wrote('taxes'), 2, 'money rules written down', 'path'],
  partner: x => [Math.max(x.wrote('need-partner'), x.wrote('roles')), 1, 'decision written down', 'path'],
  customers: x => [x.reached(1), 30, 'people contacted', 'people'],
  run: x => [x.did('weekly'), 1, 'weekly review done', 'path']
};

// Which page helps with a lesson.
const LINKS = {
  'pick-idea': ['ideas', 'Score my ideas'], 'talk-five': ['people', 'Add the people I’ll ask'], 'read-honestly': ['people', 'See what they said'],
  'ask': ['people', 'Open my people'], 'by-hand': ['people', 'Open my people'], 'saas-ladder': ['launch', 'Open the Launch page'], 'saas-launch': ['launch', 'Open the Launch page'], 'saas-private': ['launch', 'Open the Launch page'],
  'loc-job-cost': ['money', 'Use the job calculator'], 'sto-margin': ['money', 'Use the sale calculator'], 'break-even': ['money', 'Use the break-even calculator'], 'taxes': ['money', 'Set my percentage'],
  'separate-money': ['money', 'Record a sale or cost'], 'sales-math': ['money', 'Use the contact calculator'], 'outreach': ['people', 'Add people to contact'], 'intros': ['people', 'Open my people'],
  'delight': ['people', 'Open my people'], 'follow-up': ['people', 'Set follow-up dates'], 'referrals': ['people', 'Open my people'], 'numbers': ['people', 'See my real numbers'],
  'hats': ['team', 'See every job'], 'ai-team': ['team', 'Get the instructions'], 'weekly': ['ideas', 'Review parked ideas']
};

// Company jobs: name, what it does, tasks, what AI can do, what stays yours, prompt.
const ROLES = [
['CEO','Decides what matters most and says no to the rest.',['Pick one goal for the month','Decide what to stop doing','Look at the numbers every week'],['Summarize your week','List pros and cons','Ask you hard questions'],['The final decision','Your values','Promises to people'],'Act as a blunt advisor. Here is what I did this week and my numbers: [paste]. Tell me the one thing holding the business back, what I should stop doing, and one goal for next week. Ask me up to three questions first.','One goal, one stop'],
['Research','Finds out what customers struggle with and what already exists.',['Collect real complaints','Compare competitors','Keep a list of customer words'],['Search and summarize with links','Group answers into themes','Spot gaps'],['Talking to real people','Checking that sources are real'],'Find ten public complaints from my customer about [problem]. Give me the link, the date and a one-line summary in your own words. Group them by theme. Say clearly when you can’t find something, and never make one up.','Ten linked complaints'],
['Product','Decides what gets built and in what order.',['Write what the customer can finish','Keep a “later” list','Watch people use it'],['Turn notes into a short spec','Find missing steps','Suggest what to cut'],['Choosing what to leave out','Watching a real user'],'Turn these customer notes into a one-page plan for the smallest useful version: [paste]. Include who it’s for, the one job, the steps, what to leave out, and how I’ll know it works.','One-page plan'],
['Engineering','Builds it and keeps it working.',['Build the small version','Fix what breaks','Keep passwords and customer data safe'],['Write and explain code','Write tests','Find bugs'],['Approving what goes live','Keys, passwords and payments','Understanding it well enough to fix it'],'Build this plan one step at a time: [paste]. Before each step, tell me in plain words what will change. Test it yourself and show me the result. Never put passwords or keys in the code.','One tested change'],
['Marketing','Helps the right people hear about you.',['Choose one place to show up','Post something useful each week','Notice what gets replies'],['Draft posts from your notes','Reuse one idea in several formats','Suggest titles'],['Your real stories and opinions','Claims about results'],'Turn these real notes into three short posts for [place]: [paste]. Keep my casual voice, one idea each, and end with a question. Don’t add facts, results or quotes I didn’t give you.','Three posts'],
['Sales','Turns interest into a yes.',['Contact people every weekday','Make clear offers','Follow up'],['Research a company before you write','Draft a personal message','Remind you who to follow up'],['Sending it','The conversation','Agreeing a price'],'Here is one business: [paste what you know]. Draft one short message with a true detail about them and one question about [problem]. Then draft a follow-up for day 3 and day 10. No hype.','One personal message'],
['Support','Keeps customers happy so they stay and tell others.',['Answer quickly','Write down repeated questions','Tell product what annoys people'],['Draft replies','Turn answers into a help page','Sort messages by urgency'],['Refunds and apologies','Anything sensitive'],'Draft a kind, short reply to this customer: [paste, with private details removed]. Say what I’ll do and by when. Then tell me if this points to something I should fix for everyone.','Reply and one fix'],
['Finance','Knows what came in, what went out and what’s owed.',['Record every sale and cost','Send and chase invoices','Set tax money aside'],['Sort expenses into groups','Explain a term','Flag odd numbers'],['Moving money','Filing taxes','Bank logins'],'Sort these expenses into simple groups and add each group up: [paste, no account numbers]. Show your math. List anything that looks odd or that I should ask an accountant about.','Clean totals'],
['Legal and admin','Keeps the paperwork straight.',['Register the business','Use written agreements','Track renewal dates'],['Explain a contract in plain words','Make a checklist','List questions for a lawyer'],['Signing','Real legal advice, which needs a lawyer'],'Explain this agreement in plain words: [paste, names removed]. List what I’m promising, what it could cost me, and five questions to ask a lawyer. Don’t tell me it’s safe to sign.','Questions for a lawyer']
];
