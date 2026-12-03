/* Onward — Questions & answers: a searchable library of common questions, its own tab in the app.
   Written by Onward from public, trusted sources. General information only — not medical, legal or financial advice. */
(() => {
'use strict';
const T = {
  bene: 'Benefits & insurance', care: 'Caregivers & family', feel: 'Feelings & relationships', move: 'Getting around',
  health: 'Health & body', home: 'Home & accessibility', start: 'The first weeks', chair: 'Wheelchairs & equipment', work: 'Work & school', money: 'Money & legal planning'
};
const F = [
/* ---------- The first weeks ---------- */
['start', 'I just got a new diagnosis or injury. What should I do first?', 'Breathe, then focus on three things: get your diagnosis in writing, pick one "point person" to help with calls and paperwork, and start one folder for every paper you get. The Checklist in My plan lists what to do next for where you are right now.'],
['start', 'What is the difference between acute rehab and subacute rehab?', 'Acute (inpatient) rehab is intensive, usually about three hours of therapy a day, five days a week, in a rehab hospital or unit. Subacute rehab is slower-paced and usually happens in a skilled nursing facility. If you can handle more therapy, ask whether acute rehab is an option.'],
['start', 'Can I choose which rehab hospital I go to?', 'Yes. Ask the hospital case manager for a list of options that take your insurance. For spinal cord injury, ask about SCI Model System centers or CARF-accredited programs, and ask how many patients like you they treat each year.'],
['start', 'Insurance denied my inpatient rehab. What now?', 'Ask for the denial in writing and ask your doctor to request a "peer-to-peer" review with the insurance doctor. You can also file an expedited (fast) appeal. Ask the case manager to help, and keep notes of every call with names and reference numbers.'],
['start', 'What is a physiatrist?', 'A physiatrist is a doctor who specializes in physical medicine and rehabilitation (PM&R). They lead rehab, prescribe wheelchairs and therapy, and manage long-term issues like spasticity, pain, skin and bladder care.'],
['start', 'What questions should I ask before discharge?', 'Ask: Who are my follow-up doctors and when? What therapy will I get and where? What equipment and supplies are ordered, and from whom? Who do I call if something goes wrong at night? Get the answers in writing.'],
['start', 'What is a case manager and how do I get one?', 'A case manager coordinates your care, insurance approvals and discharge. Hospitals have them, and many insurance plans assign one if you ask. Call the member services number on your insurance card and ask for a case manager for a complex or catastrophic condition.'],
['start', 'How do I keep track of all the papers?', 'Use one binder or one phone album. Make sections for discharge summaries, test results, insurance letters, bills, equipment orders and benefits. Write the date and who you spoke with on everything.'],
['start', 'Is it normal to feel overwhelmed by all the information?', 'Yes, completely. You don\'t have to learn everything at once. Pick one or two tasks a week, and let a trusted person handle some of the calls.'],
['start', 'What is a peer mentor?', 'A peer mentor is someone who has lived with a similar disability and is trained to support people who are newer to it. Groups like the Reeve Foundation, United Spinal and the Amputee Coalition can connect you, often for free.'],
['start', 'How long will recovery take?', 'It depends on the condition, how severe it is, and the person. Many people keep improving for months or longer, especially with ongoing therapy. Ask your rehab doctor what they expect for you, and what would change that estimate.'],
['start', 'Should I get a second opinion?', 'It\'s reasonable for a major diagnosis, surgery or treatment decision. Most doctors expect it. Ask for copies of your records and imaging to bring along.'],

/* ---------- Wheelchairs & equipment ---------- */
['chair', 'Manual or power wheelchair: how do I decide?', 'It depends on your arm and trunk strength, endurance, shoulder health, your home and how far you travel. A seating evaluation with a PT or OT and an assistive technology professional (ATP) is the best way to decide. Some people use both.'],
['chair', 'What is a wheelchair seating evaluation?', 'A PT or OT, often with an ATP from the supplier, measures your body, checks posture and skin risk, and recommends a chair, cushion and settings. It\'s the foundation for getting a chair that fits and is covered by insurance.'],
['chair', 'How long does a custom wheelchair take to arrive?', 'Often several weeks to a few months, because of insurance approval, ordering and fitting. Ask the supplier for each stage and its expected date, and ask what loaner chair you\'ll use meanwhile.'],
['chair', 'Is the hospital loaner wheelchair OK for long-term use?', 'Usually not. Loaners rarely fit well and can cause pressure injuries or shoulder pain. Use it short-term and push to get properly fitted for your own chair.'],
['chair', 'Why is the cushion so important?', 'Your cushion spreads pressure and protects your skin, and it affects posture and stability. Air, gel and foam cushions all work differently. Get one picked during your seating evaluation, and check it daily.'],
['chair', 'What is an ATP?', 'An Assistive Technology Professional is certified by RESNA to help choose and set up equipment like complex wheelchairs. Medicare requires an ATP to be involved for many power wheelchairs.'],
['chair', 'Insurance denied my wheelchair. What can I do?', 'Ask for the denial reason in writing. Ask your doctor and therapist for a detailed letter of medical necessity that explains why you need each feature. Then appeal; many denials are reversed.'],
['chair', 'How often will insurance replace my wheelchair?', 'Medicare generally expects equipment to last about five years, though repairs are covered sooner and replacement may be possible earlier if your needs change. Other plans have their own rules, so ask yours.'],
['chair', 'My wheelchair needs repairs. Who fixes it?', 'Call the supplier who provided it. Repairs on chairs you own are often covered by insurance. Ask how long it will take and whether a loaner is available. Keep a log of breakdowns.'],
['chair', 'What is power tilt and recline?', 'Power tilt tips your whole seat back to shift pressure off your bottom; recline opens the angle between seat and back. They help with pressure relief, comfort, blood pressure and spasms. Your seating team can tell you if you need them.'],
['chair', 'What are power-assist wheels?', 'Add-on wheels or units with small motors that boost each push on a manual chair. They can save shoulders and help with hills and long distances. Some insurance plans cover them with good documentation.'],
['chair', 'What equipment might I need at home?', 'Common items include a shower chair or tub bench, commode, transfer board, hospital bed, pressure-relieving mattress, grab bars, reachers and a patient lift. Your OT can tell you which fit your needs.'],
['chair', 'Where can I borrow equipment while I wait?', 'Your state Assistive Technology program often has loan closets and reused equipment. Local disability groups, churches and ALS or MS chapters may lend items too.'],
['chair', 'How do I learn wheelchair skills like curbs and wheelies?', 'Ask your PT for wheelchair skills training. The free Wheelchair Skills Program has videos and manuals. Practice new skills with a spotter first.'],
['chair', 'How do I protect my shoulders?', 'Use long, smooth pushes, keep your chair light and well-adjusted, limit high-reach tasks, do the transfers you\'re taught, and strengthen your upper back. Ask your PT for a shoulder-protection program.'],
['chair', 'What should be in a wheelchair repair kit?', 'A pump, tire patch kit or spare tube, the right hex keys and wrenches, and your supplier\'s phone number. Power chair users should keep a charger plan and know how to put the chair in manual (freewheel) mode.'],

/* ---------- Health & body ---------- */
['health', 'What is a pressure injury (bed sore)?', 'Damage to skin and tissue from pressure, often over the tailbone, hips or heels. It can start as a red or dark spot that doesn\'t fade. Pressure injuries can become serious, so prevention every day matters.'],
['health', 'How often should I shift my weight in my wheelchair?', 'Ask your own team, because it depends on your skin and cushion. A common guideline for spinal cord injury is a pressure relief every 15 to 30 minutes, held for 1 to 2 minutes. Phone reminders can help.'],
['health', 'How do I check my skin every day?', 'Look at your tailbone, hips, heels and anywhere that touches equipment, using a long-handled mirror or a helper. Look for redness that doesn\'t fade, dark spots, blisters or warmth. Report anything new early.'],
['health', 'What is autonomic dysreflexia?', 'A sudden, dangerous rise in blood pressure that can happen in people with spinal cord injury at T6 or above. Signs include a pounding headache, flushing or sweating above the injury, and a slow heartbeat. Sit up, loosen tight clothing, check bladder and bowel, and call 911 if it doesn\'t resolve quickly.'],
['health', 'Why do I get so many urinary tract infections?', 'Nerve damage and catheters raise the risk. Signs can be different, like more spasms, fever, cloudy or smelly urine, or feeling unwell. Ask your team about drinking enough, catheter technique, clean supplies and when to test.'],
['health', 'What is a bowel program?', 'A planned routine, usually at the same time each day, to empty the bowels and prevent accidents and constipation. It can include timing, diet, fluids, medicines and techniques your nurse teaches. Train a family member too.'],
['health', 'What is spasticity and can it be treated?', 'Spasticity is muscle tightness and spasms after damage to the brain or spinal cord. Treatments include stretching, positioning, medicines like baclofen or tizanidine, botulinum toxin injections, and in some cases a baclofen pump.'],
['health', 'I have burning or electric nerve pain. Is that normal?', 'Nerve (neuropathic) pain is common after spinal cord injury, MS, stroke and amputation. It\'s real and treatable. Ask about medicines, therapy, and non-drug options, and keep a simple pain log to share with your doctor.'],
['health', 'What is phantom limb pain?', 'Pain or sensations that feel like they come from a limb that has been removed. It\'s common after amputation. Mirror therapy, medicines, desensitization and a well-fitting prosthesis can help.'],
['health', 'Why am I always tired?', 'Fatigue is common after a new disability: your body is healing, everyday tasks take more energy, and sleep, mood and medicines all play a part. Tell your doctor; they can check for treatable causes like anemia, sleep apnea or thyroid problems.'],
['health', 'What is orthostatic hypotension?', 'A drop in blood pressure when you sit or stand up, causing dizziness or fainting. It\'s common after spinal cord injury and in some neurological conditions. Compression stockings, an abdominal binder, slow position changes and fluids can help.'],
['health', 'How can I prevent blood clots?', 'Moving less raises the risk of deep vein thrombosis. Your doctor may prescribe blood thinners or compression early on. Watch for a swollen, warm or painful leg and call your doctor right away if you notice one.'],
['health', 'How do I stay at a healthy weight when I move less?', 'Your calorie needs often drop after a mobility disability. A registered dietitian can build a plan that fits your body and routine, and a PT can help you add safe exercise.'],
['health', 'Can I still exercise?', 'Yes. Exercise protects your heart, bones, shoulders and mood. Ask your PT for a home program. Adaptive gyms, hand cycles, swimming and seated workouts are all options.'],
['health', 'What happens to my bones after paralysis?', 'Bone density can drop in paralyzed limbs, raising fracture risk. Be careful with transfers and stretching, and ask your doctor about bone density testing, vitamin D and treatment options.'],
['health', 'Do I need a yearly check-up with a rehab doctor?', 'It\'s a good idea. A yearly visit with a physiatrist can catch problems early with skin, bladder, bones, shoulders, breathing and equipment.'],
['health', 'How do I manage breathing problems with a neuromuscular condition?', 'Ask about a pulmonologist, breathing tests, cough-assist devices and non-invasive ventilation. ALS and muscular dystrophy clinics coordinate this care.'],
['health', 'Is it safe to take supplements?', 'Some supplements interact with prescription medicines or affect bleeding or blood pressure. Show your doctor or pharmacist everything you take, including vitamins and herbs.'],
['health', 'How do I take care of my residual limb after amputation?', 'Wash and dry it daily, check the skin, wear a shrinker as instructed, and keep up with your prosthetist and therapist. Report sores, swelling or skin color changes early.'],
['health', 'What should be on my emergency information card?', 'Your diagnosis, injury level if SCI, medicines, allergies, doctors, emergency contacts and any special warnings like autonomic dysreflexia. Keep it in your wallet and on your phone.'],

/* ---------- Benefits & insurance ---------- */
['bene', 'What is the difference between SSDI and SSI?', 'SSDI is for people who worked and paid Social Security taxes long enough. SSI is a needs-based program for people with low income and few resources. Some people qualify for both.'],
['bene', 'When should I apply for Social Security disability?', 'If you expect to be unable to work for at least 12 months, apply as soon as you can. Decisions often take months. You can apply online, by phone or at a Social Security office.'],
['bene', 'Is there a waiting period for SSDI?', 'Usually yes: benefits generally start after five full months of disability. ALS is an exception with no waiting period.'],
['bene', 'When does Medicare start for people on SSDI?', 'Usually after 24 months of SSDI benefits. People with ALS get Medicare when SSDI begins.'],
['bene', 'What are the parts of Medicare?', 'Part A covers hospital and skilled nursing care; Part B covers doctors, outpatient care and equipment like wheelchairs; Part D covers prescriptions. Medicare Advantage (Part C) plans bundle these through private insurers.'],
['bene', 'How many days of skilled nursing care does Medicare cover?', 'Up to 100 days per benefit period if you meet the rules, such as a qualifying hospital stay. Days 1 to 20 have no daily copay; from day 21 there is a daily copay.'],
['bene', 'What is Medicaid and could I qualify?', 'Medicaid is health coverage for people with limited income and resources, run by each state. It can pay for home care and personal care attendants that Medicare and private insurance often don\'t. Your income may have dropped, so it\'s worth checking.'],
['bene', 'What are Medicare Savings Programs?', 'State programs that help people with limited income pay Medicare premiums, and sometimes deductibles and copays. Apply through your state Medicaid office.'],
['bene', 'What is Extra Help?', 'A federal program that lowers prescription drug costs for people with Medicare who have limited income and resources. You can apply through Social Security.'],
['bene', 'Can I keep my job\'s health insurance?', 'If you leave a job, COBRA may let you keep the same coverage for a time, but you usually pay the full premium. Ask HR about COBRA, and compare with Marketplace plans and Medicaid.'],
['bene', 'What is FMLA?', 'The Family and Medical Leave Act lets eligible employees take up to 12 weeks of unpaid, job-protected leave for a serious health condition, or to care for a family member. Ask HR whether you qualify.'],
['bene', 'Do I have short-term or long-term disability insurance?', 'Many employers offer it, and some people buy their own. Ask HR or check your benefits paperwork. Apply quickly, because these policies have deadlines.'],
['bene', 'How do I appeal an insurance denial?', 'Get the denial in writing, note the deadline, and ask your doctor for a letter of medical necessity. Send your appeal with records and keep copies. If the internal appeal fails, you may have the right to an outside review.'],
['bene', 'What is a SHIP counselor?', 'State Health Insurance Assistance Programs give free, unbiased Medicare counseling. They can help you compare plans and appeal denials.'],
['bene', 'What is a WIPA benefits counselor?', 'Work Incentives Planning and Assistance counselors explain, for free, how working affects SSDI, SSI and Medicaid, so you can return to work without surprises.'],
['bene', 'Can veterans get extra help?', 'Yes. The VA has a Spinal Cord Injuries and Disorders system, and veterans may qualify for health care, disability compensation, home changes and vehicle grants. A free Veterans Service Officer can help you file.'],
['bene', 'Does insurance pay for home care?', 'Medicare covers part-time home health care if you are homebound and need skilled care. Long-term help with daily tasks is more often paid by Medicaid programs, long-term care insurance, the VA or private pay.'],

/* ---------- Money & legal planning ---------- */
['money', 'What is an ABLE account?', 'A tax-advantaged savings account for people whose disability began before a certain age. Money in it generally doesn\'t count against SSI and Medicaid limits, within program rules. The age-of-onset limit rose from 26 to 46 starting in 2026.'],
['money', 'What is a special needs trust?', 'A trust that holds money for a person with a disability without disqualifying them from SSI or Medicaid, if it\'s set up correctly. Talk to a special needs or elder law attorney.'],
['money', 'What is the difference between a first-party and third-party special needs trust?', 'A first-party trust holds the disabled person\'s own money (like a settlement) and usually must pay Medicaid back after death. A third-party trust holds money from family and doesn\'t have that payback rule.'],
['money', 'What is a pooled trust?', 'A trust run by a nonprofit that pools money from many people for investment while keeping separate accounts. It can be an option when a person can\'t easily set up their own trust.'],
['money', 'What is an irrevocable trust, and who needs one?', 'A trust that generally can\'t be changed once it\'s set up. It can protect eligibility for benefits or plan for long-term care, but you give up control. It isn\'t right for everyone, so get advice from a qualified attorney.'],
['money', 'What is a durable power of attorney?', 'A legal document naming someone to handle your money and legal matters if you can\'t. "Durable" means it stays in effect if you become unable to decide for yourself.'],
['money', 'What is a health care proxy?', 'A document naming someone to make medical decisions for you if you can\'t. It\'s often paired with a living will or advance directive that writes down your wishes.'],
['money', 'Do I need a will?', 'Most adults benefit from one. If you have a disabled family member, a will can direct their inheritance into a special needs trust so they don\'t lose benefits.'],
['money', 'If someone else caused my injury, should I talk to a lawyer?', 'It\'s worth a free consultation. There are strict deadlines for injury claims, and a settlement can affect benefits, so planning matters.'],
['money', 'How do I manage money if I can\'t do it alone?', 'Options include adding a trusted person to help, a power of attorney, or a representative payee for Social Security. The Consumer Financial Protection Bureau has free guides for people managing someone else\'s money.'],
['money', 'Where can I get help paying for medicines?', 'Ask your pharmacist about generics, check NeedyMeds and drug-maker assistance programs, and see whether you qualify for Extra Help or a state program.'],
['money', 'Will a settlement or inheritance affect my SSI or Medicaid?', 'It can, because SSI and Medicaid have resource limits. Planning tools like a special needs trust or ABLE account may protect eligibility. Get advice before you accept or spend the money.'],

/* ---------- Home & accessibility ---------- */
['home', 'My front door has steps. What are my options?', 'A ramp, a vertical platform lift, or a different entrance. A good ramp slope is 1 inch of rise per 12 inches of length, so a 24-inch rise needs about 24 feet of ramp. Temporary aluminum ramps can work while you plan.'],
['home', 'My doorways are too narrow. Do I need to tear out walls?', 'Not always. Offset (swing-clear) hinges can add about two inches. Removing door stops or the door itself can help too. An OT can measure what you need.'],
['home', 'How do I make my bathroom accessible?', 'Common changes are a roll-in or curbless shower, a handheld shower head, a shower chair or tub bench, grab bars, a raised toilet seat, and space under the sink. An OT home evaluation helps you prioritize.'],
['home', 'Who pays for home modifications?', 'Possible sources include Medicaid waiver programs, the VA, state vocational rehab (if it helps you work), nonprofits, local housing programs and low-interest loans. Insurance rarely covers construction.'],
['home', 'What is a home accessibility evaluation?', 'An OT or certified specialist visits your home to identify barriers and recommend changes, from entrances to bathrooms to bed height.'],
['home', 'How do I find an accessible apartment?', 'Ask your local Center for Independent Living and public housing authority. Search listings for "ADA" or "wheelchair accessible," and ask landlords to measure door widths and thresholds. Under the Fair Housing Act, landlords must allow reasonable modifications.'],
['home', 'What is a Center for Independent Living?', 'A nonprofit run by and for people with disabilities. CILs offer peer support, independent living skills, advocacy, housing help and help moving out of nursing homes.'],
['home', 'Can I move home from a nursing home?', 'Often, yes. Ask about Medicaid home and community-based services, the "Money Follows the Person" program and your local Center for Independent Living.'],
['home', 'What smart-home tools help with limited hand use?', 'Voice assistants, smart plugs, smart lights, video doorbells and automatic door openers can make a big difference. Your state AT program may let you try them first.'],
['home', 'How do I prepare for emergencies like power outages?', 'Keep a backup power plan for power chairs and medical equipment, register with your utility\'s medical priority list, keep a go-bag with supplies and medicines, and tell local emergency services you may need help evacuating.'],

/* ---------- Getting around ---------- */
['move', 'How do I get a disability parking placard?', 'Your doctor fills out part of the form and you file it with your state motor vehicles office. Many states offer temporary and permanent placards.'],
['move', 'What is paratransit?', 'Door-to-door or curb-to-curb public transportation for people who can\'t use regular buses or trains, required under the ADA where there\'s fixed-route transit. Approval can take weeks, so apply early.'],
['move', 'Can I drive again?', 'Many wheelchair users drive with hand controls or adapted vehicles. A certified driver rehabilitation specialist can test you and recommend equipment.'],
['move', 'How do I pay for a wheelchair-accessible van?', 'Options include state vocational rehab (if needed for work), the VA, nonprofits, manufacturer rebates, and used vans. Some states offer sales tax exemptions for adaptive equipment.'],
['move', 'How do I fly with a wheelchair?', 'Tell the airline when you book, ask for an aisle chair, and gate-check your wheelchair. Remove loose parts, attach instructions, and take photos before you hand it over. Under the Air Carrier Access Act, airlines must help, and damage should be reported before you leave the airport.'],
['move', 'Are rideshare services wheelchair accessible?', 'Some cities offer wheelchair-accessible vehicle options in rideshare apps, but availability varies a lot. Local taxi companies and paratransit may be more reliable.'],
['move', 'How do I find accessible places to visit?', 'Call ahead and ask specific questions: step-free entrance? door width? accessible restroom? Reviews from other wheelchair users and apps like Google Maps\' accessibility info can help.'],

/* ---------- Work & school ---------- */
['work', 'Can I go back to work?', 'Many people do, sometimes with changes to duties, hours or equipment. Your state Vocational Rehabilitation agency and a WIPA benefits counselor can help you plan.'],
['work', 'What is a reasonable accommodation?', 'A change at work that helps you do your job, like an accessible desk, flexible schedule or remote work. Under the ADA, employers with 15 or more employees must provide reasonable accommodations unless it causes undue hardship.'],
['work', 'How do I ask for accommodations at work?', 'Tell your employer you need a change because of a medical condition, ideally in writing. You don\'t have to use special words. The Job Accommodation Network (JAN) offers free, specific ideas.'],
['work', 'What does Vocational Rehabilitation do?', 'State VR agencies help people with disabilities get or keep jobs. They may help with training, school, job search, equipment and vehicle changes needed for work.'],
['work', 'Will working make me lose my SSDI?', 'Not right away. SSDI has a trial work period and other work incentives. Talk with a WIPA counselor before you start so you understand how earnings affect your benefits.'],
['work', 'What is the Ticket to Work program?', 'A free, voluntary Social Security program that connects people on SSDI or SSI with employment services, while protecting benefits during the transition.'],
['work', 'I\'m a student. What help can I get at school?', 'Colleges have disability services offices that arrange accommodations. K–12 students may qualify for an IEP or a 504 plan. Your state parent center can help families.'],

/* ---------- Caregivers & family ---------- */
['care', 'How do I support someone who was just injured or diagnosed?', 'Show up, listen, and ask what would help instead of guessing. Offer specific help, like driving, meals or making calls. Let them make their own choices whenever possible.'],
['care', 'Should family attend therapy sessions?', 'Yes, if possible. Family who learn transfers, skin checks, bladder and bowel care and equipment use make the move home much safer.'],
['care', 'How do caregivers avoid burnout?', 'Take breaks, accept help, keep some of your own routine, and talk to someone. Respite care programs give caregivers time off. Caregiver support groups help too.'],
['care', 'What is respite care?', 'Short-term care that gives a regular caregiver a break, from a few hours to a few days. It can be at home or in a facility. Your Area Agency on Aging or Medicaid program may help pay.'],
['care', 'Can family members get paid to provide care?', 'In many states, Medicaid self-directed programs and some VA programs let you hire family members as paid caregivers. Ask your state Medicaid office.'],
['care', 'How do I talk to kids about a parent\'s new disability?', 'Use honest, simple words for their age, reassure them they\'re safe and loved, and let them ask questions. Giving them small ways to help can make them feel included.'],
['care', 'How do I find home care workers?', 'Ask your Medicaid program, home care agencies, your Center for Independent Living, and local disability groups. Check references and set clear expectations in writing.'],

/* ---------- Feelings & relationships ---------- */
['feel', 'Is it normal to feel grief, anger or numbness?', 'Yes. Grief after a new disability is normal and can come in waves. Talking with a rehabilitation psychologist, counselor or peer mentor can help. If you ever think about suicide, call or text 988.'],
['feel', 'How do I find a counselor who understands disability?', 'Ask your rehab team for a rehabilitation psychologist. Psychology Today lets you filter by issue, and many therapists offer video visits.'],
['feel', 'Will I still be able to have sex and relationships?', 'Yes. Sexual function may change, but intimacy, pleasure and relationships are absolutely possible. Ask your rehab team; they can help with function, sensation, positioning and fertility.'],
['feel', 'Can I still have children?', 'Many people with disabilities become parents. Ask your doctor about fertility, pregnancy and adaptive parenting. Groups for disabled parents share practical tips.'],
['feel', 'How do I handle people staring or asking questions?', 'You get to decide how much to share. Some people have a short, practiced answer; others choose not to answer. Peer groups are a good place to swap approaches.'],
['feel', 'I feel lonely. Where can I meet people who get it?', 'Try a peer mentor, a support group, adaptive sports or an online community. Resources, then "Community groups," lists options near you and online.'],
['feel', 'How do couples cope with a new disability?', 'Roles often change, which can be hard. Keep talking, protect time as partners and not only as caregiver and patient, and consider couples counseling.'],
['feel', 'Where can I get help right now if I\'m in crisis?', 'Call or text 988 for the Suicide & Crisis Lifeline, available 24/7. If you or someone else is in immediate danger, call 911.'],

/* ---------- More health & daily life ---------- */
['health', 'How can I dress more easily with limited hand use?', 'Try loose clothes, elastic waists, magnetic or Velcro closures, zipper pulls, and dressing sticks. An OT can teach techniques and suggest adaptive clothing brands.'],
['health', 'How can I eat independently with weak hands?', 'Built-up or angled utensils, universal cuffs, plate guards, non-slip mats and long straws can help. Ask your OT what fits you.'],
['health', 'How do I use my phone or computer with limited finger movement?', 'Voice control, voice typing, switch access, head or eye tracking, styluses and larger buttons all help. Phones and computers have many built-in accessibility settings.'],
['health', 'What is voice banking?', 'Recording your own voice so a future speech device can sound like you. It\'s often recommended early for people with ALS.'],
['health', 'Can I still play sports?', 'Yes: wheelchair basketball, tennis, rugby, hand cycling, adaptive skiing, sailing, swimming and more. Move United and local adaptive sports programs can help you start.'],
['health', 'What is functional electrical stimulation (FES)?', 'Small electrical currents that make paralyzed muscles contract, used for cycling, strength or function. Some rehab centers offer FES programs. Ask your PT or physiatrist if it fits you.'],
['health', 'Are there clinical trials I could join?', 'ClinicalTrials.gov lists studies by condition and location, and ResearchMatch connects volunteers with researchers. Talk to your doctor before joining.'],
['health', 'How do I prepare for a doctor\'s appointment?', 'Write your questions and changes since your last visit, bring your medicine list, and bring someone to take notes. Onward\'s Appointments page has a place for all of this.'],
['health', 'What vaccines are recommended for wheelchair users?', 'Many people with neuromuscular or breathing problems are at higher risk from flu, COVID-19 and pneumonia. Ask your doctor which vaccines are right for you.']
];
window.ONWARD_FAQ = F.map(([t, q, a], i) => ({ id: 'f' + i, topic: T[t], q, a }));
window.ONWARD_FAQ_KEYS = T;
window.ONWARD_FAQ_TOPICS = Object.values(T).sort((a, b) => a.replace(/^The /, '').localeCompare(b.replace(/^The /, '')));
/* ---------- the Questions & answers screen ---------- */
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, save, toast, micButton, wireMics } = A;
const $ = s => document.querySelector(s);
const main = document.getElementById('main');
const fq = { q: '', topic: '' };
V.faq = () => {
  const F = window.ONWARD_FAQ, TP = window.ONWARD_FAQ_TOPICS;
  main.innerHTML = `<div class="page-h"><h1>Questions &amp; answers</h1><p class="muted">${F.length} common questions from people who are new to using a wheelchair, with plain answers. Search, or browse by topic.</p></div>
    <label class="field" for="fqq">Search questions</label>
    <div class="inputrow"><input id="fqq" type="search" value="${esc(fq.q)}" autocomplete="off" placeholder="Try: ramp, SSDI, cushion, pain">${micButton('fqq', false)}</div>
    <div class="inputrow" style="margin-top:10px"><select id="fqt" aria-label="Topic"><option value="">All topics</option>${TP.map(t => `<option ${fq.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    <p class="muted" id="fqn" role="status" style="margin-top:12px"></p>
    <div id="fql" class="faq-list"></div>
    <section class="card" style="margin-top:18px"><h2>Didn't find your question?</h2><p class="muted">Save it to ask your care team at your next visit. It goes to My plan, under Questions.</p>
      <label class="field" for="fqask">Your question</label><div class="inputrow"><input id="fqask" type="text" autocomplete="off">${micButton('fqask', false)}</div>
      <p style="margin-top:12px"><button class="btn block" id="fqsave">${ic('plus')}Save to my questions</button></p></section>
    <p class="foot">Answers are written by Onward from public sources like Medicare.gov, SSA.gov, MSKTC and national disability organizations. They're general information, not medical, legal or financial advice. Ask your own care team about your situation.</p>`;
  const draw = () => {
    const words = fq.q.toLowerCase().split(/\s+/).filter(Boolean);
    const L = F.filter(x => (!fq.topic || x.topic === fq.topic) && words.every(w => (x.q + ' ' + x.a + ' ' + x.topic).toLowerCase().includes(w)));
    $('#fqn').textContent = `${L.length} question${L.length === 1 ? '' : 's'}${fq.topic ? ' in ' + fq.topic : ''}${words.length ? ' matching "' + fq.q.trim() + '"' : ''}`;
    const groups = fq.topic ? [fq.topic] : TP;
    $('#fql').innerHTML = groups.map(t => { const G = L.filter(x => x.topic === t).sort((a, b) => a.q.localeCompare(b.q)); return G.length ? `<h2 class="faq-h">${esc(t)}</h2><div class="stack">${G.map(x => `<details class="faq"><summary><span>${esc(x.q)}</span>${ic('chev')}</summary><p>${esc(x.a)}</p></details>`).join('')}</div>` : ''; }).join('') || '<p>No questions match. Try a different word, or save your question below to ask your care team.</p>';
  };
  let tm; $('#fqq').addEventListener('input', e => { fq.q = e.target.value; $('#fqask').value = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 150); });
  $('#fqt').onchange = e => { fq.topic = e.target.value; draw(); };
  $('#fqask').value = fq.q;
  $('#fqsave').onclick = () => { const v = $('#fqask').value.trim(); if (!v) return; S.questions.push({ id: Math.random().toString(36).slice(2, 9), q: v, a: '', done: false }); save(); $('#fqask').value = ''; toast('Saved to My plan, Questions'); };
  draw(); wireMics(main);
};
/* old community board links now open the library */
V.board = V.post = V.newpost = () => { location.replace('#/faq'); };
})();
