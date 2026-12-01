export const demoPhoto = '/legacy/demo/sink-leak.webp';
export const demoDescription = 'Water collects under the kitchen sink when I run the faucet. I first noticed it yesterday.';
export const demoPhotoReview = `What the photo may show
The photo shows a white drain pipe under a sink, with water dripping near a connection. The curved section is often called a drain trap.

What you noticed
You said water collects under your kitchen sink when you run the faucet, and you first noticed it yesterday.

What to have checked in person
Ask a plumber to find where the water is coming from and check the drain connections and nearby cabinet for water damage. Ask what work is needed and request a written quote.

A plumber visiting the home can confirm the issue.`;
export const demoQuoteFile = '/legacy/demo/kitchen-sink-quote.pdf';
export const demoQuoteName = 'kitchen-sink-quote.pdf';
export const demoQuoteText = `DEMO PLUMBING - SAMPLE QUOTE
Fictional contractor and example prices. For the Contractor Hub demo only.
Quote number: DEMO-225
Project: Kitchen sink drain repair
Reported issue: Water collects beneath the kitchen sink when the faucet runs.
Work included: Remove the existing kitchen sink drain trap. Supply and install a replacement drain trap and seals. Test the drain for leaks after installation. Remove the old parts and clean the work area.
Parts and materials: $75.00
Labor: $150.00
Total: $225.00
Payment: $75.00 deposit on acceptance. Remaining $150.00 due when the listed work is complete.
Schedule: To be agreed.
Not included: Repairs to the cabinet or other pipes if additional damage is found.
The quote does not state a warranty or the approval process for extra work.`;
const fact=(text,evidence='')=>({text,evidence,missing:!evidence});
export const demoQuoteReview = {
 notice:'Sample review for the demo quote. No AI request was made.',
 summary:'The $225 covers replacing the kitchen sink drain trap, testing for leaks, and cleanup. It does not cover cabinet repairs or other damaged pipes. Confirm the start date, warranty, and how extra work would be approved before accepting.',
 canChooseYet:'Ask for the missing terms in writing before you agree to the work.',
 quotes:[{
  quote:1,company:'Demo Plumbing (fictional)',project:'Kitchen sink drain repair',title:'Demo Plumbing · Kitchen sink drain repair',source:demoQuoteName,
  price:fact('$225 total: $75 parts and materials + $150 labor.','Parts and materials: $75.00. Labor: $150.00. Total: $225.00.'),
  takeaway:fact('The price covers a drain trap replacement, rather than every possible cause of a sink leak.'),
  pros:[fact('Replacement parts and labor are both included.'),fact('Leak testing, removal of old parts, and cleanup are included.'),fact('The deposit and remaining payment are listed: $75 upfront and $150 on completion.')],
  cons:[fact('The start date is still to be agreed.'),fact('The quote does not state whether the work has a warranty.'),fact('Cabinet repairs and other damaged pipes are excluded. It does not explain how you approve additional costs.')],
  fit:{when:'This could fit if a plumber confirms that replacing the drain trap addresses the leak.',why:'The photo alone cannot confirm which repair is needed.'},
 }],
 beforeSigning:[
  {quote:1,question:'Can you confirm where the leak is coming from and whether this replacement is enough?',reason:'The quote covers the drain trap. A visit is needed to confirm the source of the leak.'},
  {quote:1,question:'When can you start, and how long do you expect the work to take?',reason:'The schedule has not been agreed.'},
  {quote:1,question:'Does the work have a warranty, and what does it cover?',reason:'A warranty is not stated in the quote.'},
  {quote:1,question:'If you find damage to the cabinet or other pipes, will you give me the added cost and wait for my written approval?',reason:'That work is excluded from the $225 total.'},
 ],
 glossary:[{quote:1,term:'Drain trap',text:'The curved section of drain pipe under a sink. A plumber can check whether it is the source of the leak.'}],
 comparison:[],
};
export function isDemoQuote(text){
 const normalized=text.replace(/\s+/g,' ').trim();
 return normalized===demoQuoteText.replace(/\s+/g,' ').trim();
}
