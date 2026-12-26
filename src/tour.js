// The built-in walkthrough of the example document. The library and its code are made up.
const tour=(()=>{
 const b='#285bce',g='#03765f',r='#c73c3b',p='#773fb5',i='#243754'
 const box=(x,y,w,h,text,color=b,size=21,type='box')=>({type,x,y,w,h,text,color,size})
 const note=(x,y,text,color=i,size=20)=>box(x,y,0,0,text,color,size,'text')
 const line=(x,y,w,h,color=i,type='arrow')=>box(x,y,w,h,'',color,18,type)
 const views=[
  ['flow','Waiting line','What happens, and in which order?'],
  ['arch','Who keeps the line','Which system owns each record?'],
  ['sequence','Place & read back','When does a mismatch surface?'],
  ['security','Trust & privacy','What has to be verified?']
 ].map(([kind,name,why])=>({kind,name,why}))
 const place='holds.py:40–58 at v1.2 (made up)'
 const sync='catalog_sync.py:12–31 at v1.2 (made up)'
 const desk='pickup.py:21–44 at v1.2 (made up)'
 const steps=[]
 // Find a passage by its first words, so the example document can grow without renumbering this file.
 function add(kind,words,basis,title,why,code,security,...items){
  const n=passages.findIndex(q=>q.parts.join(' ').startsWith(words))+1
  if(book.example&&!n)throw Error('The example no longer says: '+words)
  steps.push({kind,n,basis,title,why,code,security,items})
 }
 add('flow','The next copy goes to','requirement','Start with a promise',
  'A reader asks for a book that is out. They join the line and wait. When a copy comes back, the first reader who is not paused gets it.',
  '','A place in line is a promise to a person. Decide who may change it before deciding how to store it.',
  note(445,30,'Who gets the next copy?',b,32),
  box(22,100,202,86,'Place hold',i,23,'ellipse'),line(233,143,78,0),
  box(320,94,245,98,'Join the line\nand wait'),line(575,143,82,0),
  box(665,94,216,98,'Copy on\nthe shelf',g))
 add('security','The Holds service checks the card','requirement','Treat the card number as input',
  'The document asks the Holds service to check the card itself. Mark the crossing from the reader’s browser to the service, so we can ask what is verified on the far side.',
  '','A check on the web page cannot enforce a rule. Look the card up again before saving anything.',
  note(436,27,'Crossing a trust boundary',p,31),line(300,78,0,403,r,'lifeline'),
  note(145,98,'Browser',i,23),note(585,98,'Holds service',b,23),
  box(35,164,176,108,'Hold form',i),line(223,218,206,0),note(365,187,'Card',p),
  box(439,138,254,160,'Active?',b,20,'diamond'),line(566,308,0,83,r),
  box(458,402,216,71,'Deny',r))
 add('arch','There is one line.','conflict','Two systems keep a line',
  'The document says there is one line and the Catalog keeps it. The code keeps a second list on the website and sends new holds across every few minutes. The time the reader pressed the button is not sent.',
  sync,'Two copies of one record will disagree one day. Choose the owner, and show only what the owner reports.',
  note(439,33,'One line, two lists',b,31),box(38,122,270,112,'Website\nHold list',b,25),
  line(317,178,269,0),note(450,133,'New hold'),note(450,214,'Time not sent',r),
  box(597,122,270,112,'Catalog\nHold list',p,24,'database'))
 add('sequence','After placing a hold','code','Read the place back',
  'The website sends the hold and then asks for the place. The answer comes from the Catalog, so the reader sees the line that will really be used.',
  place,'A hold can be saved even if the second call fails. Say so, and do not send the hold again blindly.',
  ...['Website','Holds','Catalog'].flatMap((t,k)=>[box(25+k*326,15,196,65,t,[b,g,p][k],22),line(123+k*326,92,0,410,[b,g,p][k],'lifeline')]),
  line(136,155,299,0),note(285,128,'Place hold',b),line(462,225,300,0),
  note(610,196,'Save hold',g),line(762,300,-300,0,p,'reply'),note(610,272,'Read place',p))
 add('security','A librarian matches the card','code','Match the person before the handover',
  'The desk opens the hold and compares the card with the name on it. A copy on the pickup shelf is not proof that the person in front of you asked for it.',
  desk,'A hold number is not a credential. Check the card, even when the reader knows the number.',
  line(704,218,65,0,g),box(775,151,118,136,'Open\nhold',p,18,'database'),
  line(831,298,0,82,p),box(740,391,152,91,'Match\ncard',g,19),note(153,368,'Can this person\ncollect the book?',r,21))
 add('sequence','The reader gets one message','code','Send one message, after the shelf',
  'A librarian puts the copy on the shelf and only then does the service tell the reader. A message sent when the copy is scanned in would bring people to an empty shelf.',
  desk,'Keep the title out of the message. A lock screen is not private.',
  line(461,382,301,0,g),note(609,350,'On the shelf',g),
  line(435,468,-299,0,p,'reply'),note(286,433,'Ready to collect',p))
 add('arch','H02 Dana presses','conflict','A fair line can come out wrong',
  'In case H02 Dana presses the button at 9:02 and Sam is added at the desk at 9:04. The website list reaches the Catalog at 9:06 and is stamped with that time. The website says Dana is 2nd. The Catalog says 3rd. This is worked out from the drawing. Nobody has reported it.',
  sync,'Keep the original time with the hold. Never replace it with the time a copy arrived.',
  line(732,244,0,86,p),box(583,340,296,105,'Stamped 9:06\nDana is 3rd',r,22),
  line(172,244,0,86,b),box(29,340,292,105,'Pressed 9:02\nDana is 2nd',g,22),
  note(451,391,'1 place lost',r,25),note(451,493,'Case H02',i,18))
 add('flow','Check that the hold is still open','extra','Proposed safeguard · ask once more',
  'Just before the message goes out, ask the Catalog whether this hold is still open and still first. If it is not, move to the next reader. The document asks for the first half. Checking the order again is our addition.',
  '','Read, do not write. A check that changes the line would create the problem it is looking for.',
  line(773,203,0,86,p),note(634,252,'Proposal',p),box(643,298,258,165,'Still first?',p,21,'diamond'),
  line(631,379,-127,0,g),note(563,350,'Yes',g),box(264,335,230,88,'Tell reader',g,24),
  line(772,470,0,39,r),note(598,495,'No  /  next reader',r))
 add('security','Can staff look up','question','Who can see an old hold?',
  'Past holds are deleted after 30 days, and a complaint can arrive on day 40. Decide what staff may see before someone keeps a private copy to be helpful.',
  '','Reading history is sensitive. If a record must stay longer, say who can open it and log each time they do.',
  note(147,452,'Old holds\nstill open',p,21))
 return {views,steps}
})()
