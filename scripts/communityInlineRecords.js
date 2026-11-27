const path = require('node:path');
const { COMMUNITY_CATEGORY_IDS } = require('../server/communityCategories');

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
  'meta', 'param', 'source', 'track', 'wbr'
]);
const LEGACY_SECTION_CATEGORIES = {
  'Organisations': 'community-organisations',
  'Activities': 'activities-programs',
  'Health_programs': 'health-services',
  'Events': 'events',
  'Initiatives': 'sustainable-initiatives',
  'Radio and TV stations': 'radio-tv-stations'
};
const COMMUNITY_DETAIL_RECORDS = [
  {
    "contentType": "announcement",
    "slug": "flood-advisory-2026",
    "title": {
      "en": "Flood Advisory: Rising Benue River Levels Threaten Low-Lying Jimeta Wards"
    },
    "excerpt": {
      "en": "River Benue levels at the Jimeta gauge have risen 1.4 metres in 72 hours following upstream releases from Lagdo Dam. Residents in riverbank wards should prepare for possible flooding."
    },
    "summary": {
      "en": "River Benue levels at the Jimeta gauge have risen 1.4 metres in 72 hours following upstream releases from Lagdo Dam. Residents in riverbank wards should prepare for possible flooding."
    },
    "body": {
      "en": "ADSEMA, in collaboration with the Nigeria Hydrological Services Agency, confirms that water levels are expected to peak between 15 and 18 November . Communities along the Jimeta–Njoboliyo axis face the highest risk. Temporary relief camps have been activated at Government Secondary School Jimeta and Karewa Primary School . Transport support is available for elderly and disabled residents on request."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1600&q=75",
      "alt": "Flood Advisory: Rising Benue River Levels Threaten Low-Lying Jimeta Wards",
      "credit": ""
    },
    "gallery": [],
    "category": "community-announcements",
    "tags": [
      "community-announcements",
      "Weather & Flood Alert"
    ],
    "author": "",
    "publishedAt": "2026-11-10T07:30:00",
    "location": {
      "name": "Benue riverbank, Jimeta – Njoboliyo",
      "address": "Highest risk within 500 m of the riverbank. Upper Jimeta, Dougirei and Bachure remain outside the projected flood line."
    },
    "contact": {
      "phone": "+2348030000001"
    },
    "details": {
      "announcement": {
        "priority": "critical",
        "issuingDepartment": "Adamawa State Emergency Management Agency (ADSEMA)",
        "reference": "ADSEMA/FLD/2026/041",
        "validFrom": "2026-11-10",
        "validTo": "2026-11-24",
        "affectedAreas": [
          "Jimeta Central",
          "Jambutu",
          "Karewa",
          "Yola Town",
          "Njoboliyo"
        ],
        "verified": true,
        "keyPoints": [
          "Move valuables and documents to higher ground now",
          "Avoid crossing flooded roads or bridges on foot or by vehicle",
          "Boil or treat all drinking water during the flood period"
        ],
        "actions": [
          "Pack an emergency bag (documents, medication, torch, water)",
          "Identify the nearest relief camp and route",
          "Register vulnerable household members with your ward head",
          "Switch off electricity at the mains if water enters your home",
          "Save the ADSEMA hotline in your phone"
        ],
        "attachments": [
          {
            "name": "Official Flood Circular",
            "type": "PDF",
            "size": "1.2 MB",
            "url": "#"
          },
          {
            "name": "Ward Evacuation Map",
            "type": "PDF",
            "size": "3.4 MB",
            "url": "#"
          },
          {
            "name": "Relief Camp Registration Form",
            "type": "DOCX",
            "size": "86 KB",
            "url": "#"
          }
        ],
        "contactPoints": [
          {
            "name": "ADSEMA Emergency Line",
            "role": "24/7 control room",
            "phone": "+2348030000001",
            "whatsapp": false
          },
          {
            "name": "Flood Desk WhatsApp",
            "role": "Send location & photos",
            "phone": "+2348030000002",
            "whatsapp": true
          },
          {
            "name": "Mal. Ahmed Bello",
            "role": "Nodal Officer, Jimeta",
            "phone": "+2348030000003",
            "whatsapp": false
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "announcement",
    "slug": "yedc-maintenance-nov",
    "title": {
      "en": "Planned Power Outage: Dougirei 33kV Feeder Maintenance"
    },
    "excerpt": {
      "en": "YEDC will shut down the Dougirei 33kV feeder from 9:00 AM to 5:00 PM on Saturday, 14 November for transformer upgrades and line clearing."
    },
    "summary": {
      "en": "YEDC will shut down the Dougirei 33kV feeder from 9:00 AM to 5:00 PM on Saturday, 14 November for transformer upgrades and line clearing."
    },
    "body": {
      "en": "The work replaces two ageing transformers and clears vegetation along the feeder route, which should reduce unplanned outages by up to 40% . Supply will be restored progressively from 5:00 PM. If maintenance is extended, customers will be notified by SMS."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1600&q=75",
      "alt": "Planned Power Outage: Dougirei 33kV Feeder Maintenance",
      "credit": ""
    },
    "gallery": [],
    "category": "community-announcements",
    "tags": [
      "community-announcements",
      "Utilities & Power"
    ],
    "author": "",
    "publishedAt": "2026-11-11T16:00:00",
    "location": {
      "name": "Dougirei 33kV feeder corridor",
      "address": "Affects customers served from the Dougirei injection substation. Jimeta Central and Yola Town are not affected."
    },
    "contact": {
      "phone": "+2348030000010"
    },
    "details": {
      "announcement": {
        "priority": "high",
        "issuingDepartment": "Yola Electricity Distribution Company (YEDC)",
        "reference": "YEDC/OPS/MNT/2026/118",
        "validFrom": "2026-11-14",
        "validTo": "2026-11-15",
        "affectedAreas": [
          "Dougirei",
          "Bachure",
          "Damilu",
          "Federal Housing"
        ],
        "verified": true,
        "keyPoints": [
          "Outage window: Saturday 9:00 AM – 5:00 PM",
          "Hospitals on the feeder are on a dedicated backup line",
          "Treat all lines as live at all times"
        ],
        "actions": [
          "Charge phones and power banks the night before",
          "Store perishable food appropriately",
          "Unplug sensitive appliances to avoid surge damage on restoration"
        ],
        "attachments": [
          {
            "name": "Maintenance Notice",
            "type": "PDF",
            "size": "420 KB",
            "url": "#"
          }
        ],
        "contactPoints": [
          {
            "name": "YEDC Customer Care",
            "role": "Fault & enquiries",
            "phone": "+2348030000010",
            "whatsapp": false
          },
          {
            "name": "YEDC WhatsApp Desk",
            "role": "Chat support",
            "phone": "+2348030000011",
            "whatsapp": true
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "announcement",
    "slug": "immunization-campaign",
    "title": {
      "en": "Free Measles & Polio Immunization Campaign for Children Under Five"
    },
    "excerpt": {
      "en": "A week-long campaign will vaccinate children under five against measles and polio at all primary health centres and through house-to-house teams."
    },
    "summary": {
      "en": "A week-long campaign will vaccinate children under five against measles and polio at all primary health centres and through house-to-house teams."
    },
    "body": {
      "en": "Vaccination is completely free . Teams will visit homes between 8:00 AM and 4:00 PM, and fixed posts will operate at markets and motor parks. Parents should bring their child's immunization card where available. Children without cards will still be vaccinated."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1600&q=75",
      "alt": "Free Measles & Polio Immunization Campaign for Children Under Five",
      "credit": ""
    },
    "gallery": [],
    "category": "community-announcements",
    "tags": [
      "community-announcements",
      "Public Health"
    ],
    "author": "",
    "publishedAt": "2026-11-09T09:00:00",
    "location": {
      "name": "Yola North, Yola South & Girei LGAs",
      "address": "All wards covered. Fixed posts at Jimeta Modern Market, Yola Main Market and Girei Motor Park."
    },
    "contact": {
      "phone": "+2348030000020"
    },
    "details": {
      "announcement": {
        "priority": "routine",
        "issuingDepartment": "Adamawa State Primary Health Care Development Agency",
        "reference": "ADSPHCDA/IMM/2026/07",
        "validFrom": "2026-11-16",
        "validTo": "2026-11-22",
        "affectedAreas": [
          "Yola North LGA",
          "Yola South LGA",
          "Girei LGA"
        ],
        "verified": true,
        "keyPoints": [
          "Free for all children aged 0–59 months",
          "Vaccines are safe and approved by NAFDAC",
          "Each child's finger will be marked after vaccination"
        ],
        "actions": [
          "Locate your child's immunization card",
          "Keep children at home during team visits or visit a health centre",
          "Tell neighbours with young children"
        ],
        "attachments": [
          {
            "name": "Campaign Flyer (Hausa / English / Fulfulde)",
            "type": "PDF",
            "size": "2.1 MB",
            "url": "#"
          }
        ],
        "contactPoints": [
          {
            "name": "PHC Hotline",
            "role": "Campaign enquiries",
            "phone": "+2348030000020",
            "whatsapp": false
          },
          {
            "name": "Health Desk WhatsApp",
            "role": "Report missed children",
            "phone": "+2348030000021",
            "whatsapp": true
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "news",
    "slug": "jimeta-flyover",
    "title": {
      "en": "Jimeta Flyover Hits 70% Completion as Traffic Diversions Ease"
    },
    "excerpt": {
      "en": "The ₦18.6 billion interchange at Jimeta roundabout is on track for commissioning in early 2027, state engineers say."
    },
    "summary": {
      "en": "The ₦18.6 billion interchange at Jimeta roundabout is on track for commissioning in early 2027, state engineers say."
    },
    "body": {
      "en": "Construction crews working around the clock at the Jimeta roundabout have pushed the state's flagship interchange project past the 70 percent mark, according to the Adamawa State Ministry of Works. The structure is designed to ease chronic congestion along the Yola–Jimeta corridor. Ahead of schedule Engineers credit the progress to the completion of all twelve pier foundations before the rainy season. Deck-beam installation began in October. This is not just a bridge — it reconnects Jimeta's commercial heart with the rest of the state. Engr. Musa Adamu, Project Director 20 min average reduction in peak-hour delays since new diversions opened Traders at Jimeta Modern Market say footfall, which dipped during early works, is recovering. The ministry has promised improved pedestrian walkways and streetlights as part of the final phase."
    },
    "image": {
      "url": "",
      "alt": "Jimeta Flyover Hits 70% Completion as Traffic Diversions Ease",
      "credit": "Photo: Yola AI Info Hub / Sample"
    },
    "gallery": [],
    "category": "top-stories",
    "tags": [
      "top-stories",
      "Infrastructure",
      "JimetaFlyover",
      "AdamawaRoads",
      "UrbanYola"
    ],
    "author": "Aisha Mohammed",
    "publishedAt": "2026-11-11T08:15:00",
    "location": {},
    "contact": {},
    "details": {
      "news": {
        "section": "Infrastructure",
        "kicker": "State Development",
        "updatedAt": "2026-11-12T07:40:00",
        "takeaways": [
          "Flyover now 70% complete, up from 52% in July",
          "Commissioning targeted for Q1 2027",
          "New diversion routes cut peak delays by 20 minutes"
        ],
        "bodyBlocks": [
          {
            "type": "p",
            "text": "Construction crews working around the clock at the Jimeta roundabout have pushed the state's flagship interchange project past the 70 percent mark, according to the Adamawa State Ministry of Works. The structure is designed to ease chronic congestion along the Yola–Jimeta corridor."
          },
          {
            "type": "h3",
            "text": "Ahead of schedule"
          },
          {
            "type": "p",
            "text": "Engineers credit the progress to the completion of all twelve pier foundations before the rainy season. Deck-beam installation began in October."
          },
          {
            "type": "quote",
            "text": "This is not just a bridge — it reconnects Jimeta's commercial heart with the rest of the state.",
            "detail": "Engr. Musa Adamu, Project Director"
          },
          {
            "type": "stat",
            "text": "20 min",
            "detail": "average reduction in peak-hour delays since new diversions opened"
          }
        ],
        "verified": true,
        "readMinutes": 2,
        "views": 4821,
        "likes": 312,
        "authorDesk": "Infrastructure Desk",
        "authorAvatar": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=200&q=75",
        "authorBio": "Aisha covers roads, housing and urban planning across Adamawa State.",
        "authorBeat": "Urban Development",
        "authorEmail": "aisha.m@yolahub.ng",
        "authorSocial": "@aishawrites"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "news",
    "slug": "mau-tech-hub",
    "title": {
      "en": "MAU Yola Opens North-East's Largest Student Tech Hub"
    },
    "excerpt": {
      "en": "The 400-seat innovation centre offers free coding bootcamps, high-speed internet and startup mentoring for students across the region."
    },
    "summary": {
      "en": "The 400-seat innovation centre offers free coding bootcamps, high-speed internet and startup mentoring for students across the region."
    },
    "body": {
      "en": "Modibbo Adama University, Yola, has opened a new innovation hub that university officials describe as the largest of its kind in the North-East. The centre will run cohort-based programmes open to students from any institution in Adamawa State. Built for founders Beyond training, the hub houses an incubation floor where selected teams receive mentoring from industry partners and access to cloud credits. Talent here has always been abundant. What was missing was the space and the tools. Vice-Chancellor, MAU Yola 2,000 students expected to complete bootcamps in the first year Applications for the first cohort close on 30 November."
    },
    "image": {
      "url": "",
      "alt": "MAU Yola Opens North-East's Largest Student Tech Hub",
      "credit": "Photo: Yola AI Info Hub / Sample"
    },
    "gallery": [],
    "category": "top-stories",
    "tags": [
      "top-stories",
      "Tech & Education",
      "MAUYola",
      "TechHub",
      "DigitalAdamawa"
    ],
    "author": "Ibrahim Danjuma",
    "publishedAt": "2026-11-10T11:00:00",
    "location": {},
    "contact": {},
    "details": {
      "news": {
        "section": "Tech & Education",
        "kicker": "Innovation",
        "updatedAt": "2026-11-10T15:20:00",
        "takeaways": [
          "400 workstations and 1 Gbps connectivity",
          "Free 12-week bootcamps in software, data and design",
          "Seed grants of up to ₦5 million for student startups"
        ],
        "bodyBlocks": [
          {
            "type": "p",
            "text": "Modibbo Adama University, Yola, has opened a new innovation hub that university officials describe as the largest of its kind in the North-East. The centre will run cohort-based programmes open to students from any institution in Adamawa State."
          },
          {
            "type": "h3",
            "text": "Built for founders"
          },
          {
            "type": "p",
            "text": "Beyond training, the hub houses an incubation floor where selected teams receive mentoring from industry partners and access to cloud credits."
          },
          {
            "type": "quote",
            "text": "Talent here has always been abundant. What was missing was the space and the tools.",
            "detail": "Vice-Chancellor, MAU Yola"
          },
          {
            "type": "stat",
            "text": "2,000",
            "detail": "students expected to complete bootcamps in the first year"
          }
        ],
        "verified": true,
        "readMinutes": 2,
        "views": 7310,
        "likes": 598,
        "authorDesk": "Tech & Education",
        "authorAvatar": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=75",
        "authorBio": "Ibrahim reports on education, digital skills and startups in northern Nigeria.",
        "authorBeat": "Technology",
        "authorEmail": "ibrahim.d@yolahub.ng",
        "authorSocial": "@ibdanjuma"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "news",
    "slug": "benue-trade-exports",
    "title": {
      "en": "Benue Valley Grain Exports Through Yola Rise 35% This Season"
    },
    "excerpt": {
      "en": "Improved river logistics and new storage facilities are helping Adamawa farmers reach Cameroon and Chad markets faster."
    },
    "summary": {
      "en": "Improved river logistics and new storage facilities are helping Adamawa farmers reach Cameroon and Chad markets faster."
    },
    "body": {
      "en": "Grain traders moving produce through Yola recorded their strongest season in five years, according to figures from the state Ministry of Agriculture. Maize, sorghum and rice dominate the volumes. Storage changes the game New warehouses have reduced post-harvest losses, allowing farmers to hold stock until prices improve rather than selling at harvest. For the first time, I sold my maize when I wanted to — not when I had to. Hajiya Zainab, farmer, Girei 35% year-on-year growth in grain export volumes Officials are now pushing for dredging of the Benue to extend the navigable season."
    },
    "image": {
      "url": "",
      "alt": "Benue Valley Grain Exports Through Yola Rise 35% This Season",
      "credit": "Photo: Yola AI Info Hub / Sample"
    },
    "gallery": [],
    "category": "top-stories",
    "tags": [
      "top-stories",
      "Economy & Trade",
      "BenueTrade",
      "AdamawaFarmers",
      "AgriExports"
    ],
    "author": "Fatima Yakubu",
    "publishedAt": "2026-11-08T07:00:00",
    "location": {},
    "contact": {},
    "details": {
      "news": {
        "section": "Economy & Trade",
        "kicker": "Agriculture",
        "updatedAt": "2026-11-09T09:10:00",
        "takeaways": [
          "Maize and sorghum exports up 35% year-on-year",
          "Three new warehouses opened in Girei and Numan",
          "Farmers report 15% higher farm-gate prices"
        ],
        "bodyBlocks": [
          {
            "type": "p",
            "text": "Grain traders moving produce through Yola recorded their strongest season in five years, according to figures from the state Ministry of Agriculture. Maize, sorghum and rice dominate the volumes."
          },
          {
            "type": "h3",
            "text": "Storage changes the game"
          },
          {
            "type": "p",
            "text": "New warehouses have reduced post-harvest losses, allowing farmers to hold stock until prices improve rather than selling at harvest."
          },
          {
            "type": "quote",
            "text": "For the first time, I sold my maize when I wanted to — not when I had to.",
            "detail": "Hajiya Zainab, farmer, Girei"
          },
          {
            "type": "stat",
            "text": "35%",
            "detail": "year-on-year growth in grain export volumes"
          }
        ],
        "verified": true,
        "readMinutes": 2,
        "views": 3195,
        "likes": 204,
        "authorDesk": "Business Desk",
        "authorAvatar": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=75",
        "authorBio": "Fatima covers agriculture, markets and cross-border trade.",
        "authorBeat": "Economy",
        "authorEmail": "fatima.y@yolahub.ng",
        "authorSocial": "@fatimayakubu"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "adamawa-youth-vanguard",
    "title": {
      "en": "Adamawa Youth Vanguard"
    },
    "excerpt": {
      "en": "Equipping young people in Yola with skills, voice and opportunity to lead the future of Adamawa."
    },
    "summary": {
      "en": "Equipping young people in Yola with skills, voice and opportunity to lead the future of Adamawa."
    },
    "body": {
      "en": "Founded by a group of MAU graduates, AYV runs leadership clubs in 28 secondary schools and a youth employability centre in Jimeta. The organization partners with the State Ministry of Youth and international donors to deliver mentorship, civic education and digital skills."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=75",
      "alt": "Adamawa Youth Vanguard",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=75",
        "alt": "Adamawa Youth Vanguard"
      },
      {
        "url": "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=75",
        "alt": "Adamawa Youth Vanguard"
      },
      {
        "url": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=75",
        "alt": "Adamawa Youth Vanguard"
      }
    ],
    "category": "community-organisations",
    "tags": [
      "community-organisations"
    ],
    "author": "",
    "location": {
      "address": "No. 14 Galadima Aminu Way, Jimeta, Yola North"
    },
    "contact": {
      "phone": "+2348030000101",
      "email": "info@ayv.org.ng",
      "website": "ayv.org.ng"
    },
    "details": {
      "organization": {
        "acronym": "AYV",
        "type": "Youth Development NGO",
        "foundedYear": 2014,
        "registration": "CAC/IT/NO 74219",
        "mission": "Equipping young people in Yola with skills, voice and opportunity to lead the future of Adamawa.",
        "about": [
          "Founded by a group of MAU graduates, AYV runs leadership clubs in 28 secondary schools and a youth employability centre in Jimeta.",
          "The organization partners with the State Ministry of Youth and international donors to deliver mentorship, civic education and digital skills."
        ],
        "focus": [
          {
            "icon": "fa-laptop-code",
            "label": "Digital skills"
          },
          {
            "icon": "fa-landmark",
            "label": "Civic education"
          },
          {
            "icon": "fa-handshake",
            "label": "Mentorship"
          },
          {
            "icon": "fa-briefcase",
            "label": "Job placement"
          }
        ],
        "leaders": [
          {
            "name": "Musa Abdullahi",
            "role": "Executive Director",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Hauwa Bello",
            "role": "Programmes Lead",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Daniel Yakubu",
            "role": "Finance Officer",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "impact": [
          {
            "value": "12,400",
            "label": "Youths reached"
          },
          {
            "value": "28",
            "label": "School clubs"
          },
          {
            "value": "640",
            "label": "Jobs placed"
          },
          {
            "value": "9",
            "label": "LGAs covered"
          }
        ],
        "hours": "Mon–Fri, 9:00 AM – 5:00 PM"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "jimeta-women-farmers",
    "title": {
      "en": "Women Farmers Cooperative of Jimeta"
    },
    "excerpt": {
      "en": "Helping women farmers grow more, earn more and own their future along the Benue Valley."
    },
    "summary": {
      "en": "Helping women farmers grow more, earn more and own their future along the Benue Valley."
    },
    "body": {
      "en": "The cooperative brings together over 1,800 women who farm rice, maize and vegetables along the Benue floodplain. Members share tractors, access group loans and sell through a joint warehouse that secures better prices at Jimeta Modern Market."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=75",
      "alt": "Women Farmers Cooperative of Jimeta",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=75",
        "alt": "Women Farmers Cooperative of Jimeta"
      },
      {
        "url": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=75",
        "alt": "Women Farmers Cooperative of Jimeta"
      },
      {
        "url": "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1200&q=75",
        "alt": "Women Farmers Cooperative of Jimeta"
      }
    ],
    "category": "community-organisations",
    "tags": [
      "community-organisations"
    ],
    "author": "",
    "location": {
      "address": "Cooperative House, Old Market Road, Jimeta"
    },
    "contact": {
      "phone": "+2348030000102",
      "email": "wfc.jimeta@mail.ng",
      "website": "wfcjimeta.ng"
    },
    "details": {
      "organization": {
        "acronym": "WFC",
        "type": "Agricultural Cooperative",
        "foundedYear": 2009,
        "registration": "ADS/COOP/2009/118",
        "mission": "Helping women farmers grow more, earn more and own their future along the Benue Valley.",
        "about": [
          "The cooperative brings together over 1,800 women who farm rice, maize and vegetables along the Benue floodplain.",
          "Members share tractors, access group loans and sell through a joint warehouse that secures better prices at Jimeta Modern Market."
        ],
        "focus": [
          {
            "icon": "fa-wheat-awn",
            "label": "Crop production"
          },
          {
            "icon": "fa-coins",
            "label": "Micro-loans"
          },
          {
            "icon": "fa-warehouse",
            "label": "Shared storage"
          },
          {
            "icon": "fa-scale-balanced",
            "label": "Fair pricing"
          }
        ],
        "leaders": [
          {
            "name": "Hajiya Aisha Umar",
            "role": "Chairperson",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Grace Philemon",
            "role": "Secretary",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "impact": [
          {
            "value": "1,800+",
            "label": "Members"
          },
          {
            "value": "₦94m",
            "label": "Loans issued"
          },
          {
            "value": "3",
            "label": "Warehouses"
          },
          {
            "value": "38%",
            "label": "Income rise"
          }
        ],
        "hours": "Mon–Sat, 8:00 AM – 4:00 PM"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "yola-peace-initiative",
    "title": {
      "en": "Yola Peace & Reconciliation Initiative"
    },
    "excerpt": {
      "en": "Building bridges between communities so every household in Adamawa can live in safety and dignity."
    },
    "summary": {
      "en": "Building bridges between communities so every household in Adamawa can live in safety and dignity."
    },
    "body": {
      "en": "YPRI convenes religious leaders, youth and traditional rulers to resolve disputes before they escalate. Its early-warning network of 200 volunteers reports tensions to a central desk that coordinates mediation teams."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1600&q=75",
      "alt": "Yola Peace & Reconciliation Initiative",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=75",
        "alt": "Yola Peace & Reconciliation Initiative"
      },
      {
        "url": "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=75",
        "alt": "Yola Peace & Reconciliation Initiative"
      },
      {
        "url": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=75",
        "alt": "Yola Peace & Reconciliation Initiative"
      }
    ],
    "category": "community-organisations",
    "tags": [
      "community-organisations"
    ],
    "author": "",
    "location": {
      "address": "Peace House, Bekaji Estate, Jimeta"
    },
    "contact": {
      "phone": "+2348030000103",
      "email": "desk@ypri.org",
      "website": "ypri.org"
    },
    "details": {
      "organization": {
        "acronym": "YPRI",
        "type": "Interfaith Peacebuilding Network",
        "foundedYear": 2016,
        "registration": "CAC/IT/NO 90231",
        "mission": "Building bridges between communities so every household in Adamawa can live in safety and dignity.",
        "about": [
          "YPRI convenes religious leaders, youth and traditional rulers to resolve disputes before they escalate.",
          "Its early-warning network of 200 volunteers reports tensions to a central desk that coordinates mediation teams."
        ],
        "focus": [
          {
            "icon": "fa-dove",
            "label": "Mediation"
          },
          {
            "icon": "fa-mosque",
            "label": "Interfaith dialogue"
          },
          {
            "icon": "fa-tower-cell",
            "label": "Early warning"
          },
          {
            "icon": "fa-house-medical",
            "label": "Trauma care"
          }
        ],
        "leaders": [
          {
            "name": "Rev. Samuel Ngida",
            "role": "Co-Chair",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Imam Bashir Lawan",
            "role": "Co-Chair",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Ruth Adamu",
            "role": "Coordinator",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "impact": [
          {
            "value": "340",
            "label": "Disputes mediated"
          },
          {
            "value": "200",
            "label": "Volunteers"
          },
          {
            "value": "52",
            "label": "Communities"
          },
          {
            "value": "7 yrs",
            "label": "Active"
          }
        ],
        "hours": "24/7 early-warning desk"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "jimeta-coding-bootcamp",
    "title": {
      "en": "Jimeta Youth Coding Bootcamp"
    },
    "excerpt": {
      "en": "A free 12-week, hands-on programme taking young people in Yola from zero to job-ready web developers."
    },
    "summary": {
      "en": "A free 12-week, hands-on programme taking young people in Yola from zero to job-ready web developers."
    },
    "body": {
      "en": "A free 12-week, hands-on programme taking young people in Yola from zero to job-ready web developers."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1600&q=75",
      "alt": "Jimeta Youth Coding Bootcamp",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=75",
        "alt": "Jimeta Youth Coding Bootcamp"
      },
      {
        "url": "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=75",
        "alt": "Jimeta Youth Coding Bootcamp"
      },
      {
        "url": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=75",
        "alt": "Jimeta Youth Coding Bootcamp"
      }
    ],
    "category": "activities-programs",
    "tags": [
      "activities-programs",
      "Digital Skills"
    ],
    "author": "",
    "eventDate": "2026-12-07",
    "location": {
      "address": "MAU Tech Hub, Girei Road"
    },
    "contact": {},
    "details": {
      "program": {
        "type": "Digital Skills",
        "host": "MAU Tech Hub × Adamawa Youth Vanguard",
        "lead": "A free 12-week, hands-on programme taking young people in Yola from zero to job-ready web developers.",
        "startDate": "2026-12-07",
        "duration": "12 weeks",
        "schedule": "Mon, Wed, Fri · 4–7 PM",
        "venue": "MAU Tech Hub, Girei Road",
        "fee": "Free",
        "ageRange": "16–30",
        "seats": 60,
        "filled": 47,
        "curriculum": [
          {
            "period": "Weeks 1–3",
            "title": "Foundations",
            "description": "Computers, internet, HTML and CSS basics"
          },
          {
            "period": "Weeks 4–6",
            "title": "JavaScript",
            "description": "Logic, interactivity and small projects"
          },
          {
            "period": "Weeks 7–9",
            "title": "Build",
            "description": "Team projects for real Yola businesses"
          },
          {
            "period": "Weeks 10–12",
            "title": "Launch",
            "description": "Portfolio, interviews and demo day"
          }
        ],
        "eligibility": [
          "Resident of Adamawa State",
          "Aged between 16 and 30",
          "Can commit 9 hours per week",
          "Basic reading in English"
        ],
        "mentors": [
          {
            "name": "Ibrahim Danjuma",
            "role": "Lead instructor",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Hauwa Bello",
            "role": "Career coach",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "literacy-outreach",
    "title": {
      "en": "Modibbo Adama Adult Literacy Outreach"
    },
    "excerpt": {
      "en": "Evening reading and numeracy classes in Hausa, Fulfulde and English for adults who missed school."
    },
    "summary": {
      "en": "Evening reading and numeracy classes in Hausa, Fulfulde and English for adults who missed school."
    },
    "body": {
      "en": "Evening reading and numeracy classes in Hausa, Fulfulde and English for adults who missed school."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1600&q=75",
      "alt": "Modibbo Adama Adult Literacy Outreach",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=1200&q=75",
        "alt": "Modibbo Adama Adult Literacy Outreach"
      },
      {
        "url": "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=75",
        "alt": "Modibbo Adama Adult Literacy Outreach"
      },
      {
        "url": "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=75",
        "alt": "Modibbo Adama Adult Literacy Outreach"
      }
    ],
    "category": "activities-programs",
    "tags": [
      "activities-programs",
      "Education"
    ],
    "author": "",
    "eventDate": "2026-11-23",
    "location": {
      "address": "12 ward centres across Yola"
    },
    "contact": {},
    "details": {
      "program": {
        "type": "Education",
        "host": "Adamawa Agency for Mass Literacy",
        "lead": "Evening reading and numeracy classes in Hausa, Fulfulde and English for adults who missed school.",
        "startDate": "2026-11-23",
        "duration": "6 months",
        "schedule": "Tue & Thu · 5–7 PM",
        "venue": "12 ward centres across Yola",
        "fee": "Free",
        "ageRange": "18+",
        "seats": 200,
        "filled": 122,
        "curriculum": [
          {
            "period": "Month 1",
            "title": "Letters & sounds",
            "description": "Reading the alphabet in your language"
          },
          {
            "period": "Months 2–3",
            "title": "Everyday reading",
            "description": "Signs, receipts, medicine labels"
          },
          {
            "period": "Months 4–5",
            "title": "Numbers",
            "description": "Market maths and mobile money"
          },
          {
            "period": "Month 6",
            "title": "Certificate",
            "description": "Assessment and graduation ceremony"
          }
        ],
        "eligibility": [
          "Aged 18 or above",
          "Little or no formal schooling",
          "Lives near a ward centre"
        ],
        "mentors": [
          {
            "name": "Mal. Usman Garba",
            "role": "Coordinator",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Mrs Ladi Musa",
            "role": "Facilitator",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "tailoring-fellowship",
    "title": {
      "en": "Benue Valley Tailoring & Fashion Fellowship"
    },
    "excerpt": {
      "en": "Learn tailoring, design and small business skills — and graduate with your own sewing machine."
    },
    "summary": {
      "en": "Learn tailoring, design and small business skills — and graduate with your own sewing machine."
    },
    "body": {
      "en": "Learn tailoring, design and small business skills — and graduate with your own sewing machine."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1600&q=75",
      "alt": "Benue Valley Tailoring & Fashion Fellowship",
      "credit": ""
    },
    "gallery": [
      {
        "url": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=75",
        "alt": "Benue Valley Tailoring & Fashion Fellowship"
      },
      {
        "url": "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=75",
        "alt": "Benue Valley Tailoring & Fashion Fellowship"
      },
      {
        "url": "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=75",
        "alt": "Benue Valley Tailoring & Fashion Fellowship"
      }
    ],
    "category": "activities-programs",
    "tags": [
      "activities-programs",
      "Vocational Training"
    ],
    "author": "",
    "eventDate": "2027-01-11",
    "location": {
      "address": "Cooperative House, Jimeta"
    },
    "contact": {},
    "details": {
      "program": {
        "type": "Vocational Training",
        "host": "Women Farmers Cooperative of Jimeta",
        "lead": "Learn tailoring, design and small business skills — and graduate with your own sewing machine.",
        "startDate": "2027-01-11",
        "duration": "16 weeks",
        "schedule": "Mon–Thu · 9 AM–1 PM",
        "venue": "Cooperative House, Jimeta",
        "fee": "₦5,000 (refundable)",
        "ageRange": "18–45",
        "seats": 40,
        "filled": 38,
        "curriculum": [
          {
            "period": "Weeks 1–4",
            "title": "Basics",
            "description": "Measurements, cutting and machine use"
          },
          {
            "period": "Weeks 5–10",
            "title": "Garments",
            "description": "Traditional and modern styles"
          },
          {
            "period": "Weeks 11–14",
            "title": "Business",
            "description": "Pricing, bookkeeping, selling online"
          },
          {
            "period": "Weeks 15–16",
            "title": "Showcase",
            "description": "Fashion show and starter kit"
          }
        ],
        "eligibility": [
          "Women and young people aged 18–45",
          "Resident of Yola North, Yola South or Girei",
          "Committed to finishing all 16 weeks"
        ],
        "mentors": [
          {
            "name": "Grace Philemon",
            "role": "Master tailor",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "gotel-radio-tv",
    "title": {
      "en": "Gotel Radio & TV"
    },
    "excerpt": {
      "en": "The voice of the North-East"
    },
    "summary": {
      "en": "The voice of the North-East"
    },
    "body": {
      "en": "The voice of the North-East Gotel Communications, Bekaji, Jimeta"
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1600&q=75",
      "alt": "Gotel Radio & TV",
      "credit": ""
    },
    "gallery": [],
    "category": "radio-tv-stations",
    "tags": [
      "radio-tv-stations"
    ],
    "author": "",
    "location": {
      "address": "Gotel Communications, Bekaji, Jimeta"
    },
    "contact": {
      "phone": "+2348030000201",
      "email": "news@gotel.ng"
    },
    "details": {
      "station": {
        "stationType": "Private Radio & Television",
        "establishedYear": 2009,
        "tagline": "The voice of the North-East",
        "frequencies": [
          {
            "band": "FM",
            "value": "95.5"
          },
          {
            "band": "AM",
            "value": "1404"
          },
          {
            "band": "TV",
            "value": "UHF 25"
          }
        ],
        "schedule": [
          {
            "time": "06:00",
            "title": "Barka da Safiya — morning news & talk",
            "language": "Hausa"
          },
          {
            "time": "09:00",
            "title": "Business Hour",
            "language": "English"
          },
          {
            "time": "12:00",
            "title": "Lunchtime Request Show",
            "language": "Hausa"
          },
          {
            "time": "15:00",
            "title": "Sports Arena",
            "language": "English"
          },
          {
            "time": "18:00",
            "title": "Fulfulde News",
            "language": "Fulfulde"
          },
          {
            "time": "20:00",
            "title": "Gotel Prime Time News",
            "language": "English"
          },
          {
            "time": "22:00",
            "title": "Night Groove",
            "language": "Music"
          }
        ],
        "presenters": [
          {
            "name": "Aminu Sule",
            "role": "Morning anchor",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Zainab Ali",
            "role": "Prime Time News",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "coverage": [
          "Adamawa",
          "Taraba",
          "Gombe",
          "Borno (south)",
          "N. Cameroon"
        ],
        "contactLines": [
          {
            "icon": "fa-phone",
            "label": "Studio line",
            "value": "+2348030000201"
          },
          {
            "icon": "fa-whatsapp",
            "label": "WhatsApp",
            "value": "+2348030000202"
          },
          {
            "icon": "fa-envelope",
            "label": "Newsroom",
            "value": "news@gotel.ng"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "fombina-fm",
    "title": {
      "en": "Fombina FM 101.5 (FRCN)"
    },
    "excerpt": {
      "en": "Radio Nigeria in Adamawa"
    },
    "summary": {
      "en": "Radio Nigeria in Adamawa"
    },
    "body": {
      "en": "Radio Nigeria in Adamawa FRCN Yola, Yola–Numan Road"
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1600&q=75",
      "alt": "Fombina FM 101.5 (FRCN)",
      "credit": ""
    },
    "gallery": [],
    "category": "radio-tv-stations",
    "tags": [
      "radio-tv-stations"
    ],
    "author": "",
    "location": {
      "address": "FRCN Yola, Yola–Numan Road"
    },
    "contact": {
      "phone": "+2348030000211"
    },
    "details": {
      "station": {
        "stationType": "Federal Public Radio",
        "establishedYear": 1976,
        "tagline": "Radio Nigeria in Adamawa",
        "frequencies": [
          {
            "band": "FM",
            "value": "101.5"
          }
        ],
        "schedule": [
          {
            "time": "06:00",
            "title": "Network news relay",
            "language": "English"
          },
          {
            "time": "07:00",
            "title": "Lafiya Jari — health",
            "language": "Hausa"
          },
          {
            "time": "10:00",
            "title": "Farmers' Hour",
            "language": "Hausa"
          },
          {
            "time": "13:00",
            "title": "Women & Family",
            "language": "English"
          },
          {
            "time": "16:00",
            "title": "Youth Voices",
            "language": "English"
          },
          {
            "time": "19:00",
            "title": "News in Fulfulde",
            "language": "Fulfulde"
          },
          {
            "time": "21:00",
            "title": "Classic Highlife",
            "language": "Music"
          }
        ],
        "presenters": [
          {
            "name": "Bello Garba",
            "role": "Farmers' Hour",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Ruth Adamu",
            "role": "Women & Family",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "coverage": [
          "Adamawa",
          "Taraba",
          "Gombe"
        ],
        "contactLines": [
          {
            "icon": "fa-phone",
            "label": "Studio line",
            "value": "+2348030000211"
          },
          {
            "icon": "fa-whatsapp",
            "label": "WhatsApp",
            "value": "+2348030000212"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "abc-yola",
    "title": {
      "en": "Adamawa Broadcasting Corporation"
    },
    "excerpt": {
      "en": "Informing every Adamawa home"
    },
    "summary": {
      "en": "Informing every Adamawa home"
    },
    "body": {
      "en": "Informing every Adamawa home ABC House, Federal Secretariat Road, Yola"
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=1600&q=75",
      "alt": "Adamawa Broadcasting Corporation",
      "credit": ""
    },
    "gallery": [],
    "category": "radio-tv-stations",
    "tags": [
      "radio-tv-stations"
    ],
    "author": "",
    "location": {
      "address": "ABC House, Federal Secretariat Road, Yola"
    },
    "contact": {
      "phone": "+2348030000221",
      "email": "info@abcyola.ng"
    },
    "details": {
      "station": {
        "stationType": "State Radio & TV",
        "establishedYear": 1980,
        "tagline": "Informing every Adamawa home",
        "frequencies": [
          {
            "band": "FM",
            "value": "102.5"
          },
          {
            "band": "TV",
            "value": "UHF 47"
          },
          {
            "band": "Sat",
            "value": "DStv 263"
          }
        ],
        "schedule": [
          {
            "time": "07:00",
            "title": "Good Morning Adamawa",
            "language": "English"
          },
          {
            "time": "10:00",
            "title": "Government House Hour",
            "language": "English"
          },
          {
            "time": "13:00",
            "title": "Tambaya da Amsa — call-in",
            "language": "Hausa"
          },
          {
            "time": "16:00",
            "title": "Kids' Corner",
            "language": "English"
          },
          {
            "time": "19:00",
            "title": "ABC Network News",
            "language": "English"
          },
          {
            "time": "21:00",
            "title": "Drama: Rayuwa",
            "language": "Hausa"
          }
        ],
        "presenters": [
          {
            "name": "Hauwa Bello",
            "role": "Good Morning Adamawa",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Daniel Yakubu",
            "role": "Network News",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "coverage": [
          "All 21 Adamawa LGAs",
          "Nationwide on satellite"
        ],
        "contactLines": [
          {
            "icon": "fa-phone",
            "label": "Studio line",
            "value": "+2348030000221"
          },
          {
            "icon": "fa-envelope",
            "label": "Programmes",
            "value": "info@abcyola.ng"
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "adamawa-agro-fair",
    "title": {
      "en": "Adamawa Cultural & Agro Fair 2026"
    },
    "excerpt": {
      "en": "Three days of Fulani durbar horsemen, Bachama dance troupes, food stalls and the biggest farm-produce exhibition in the North-East."
    },
    "summary": {
      "en": "Three days of Fulani durbar horsemen, Bachama dance troupes, food stalls and the biggest farm-produce exhibition in the North-East."
    },
    "body": {
      "en": "Three days of Fulani durbar horsemen, Bachama dance troupes, food stalls and the biggest farm-produce exhibition in the North-East."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=75",
      "alt": "Adamawa Cultural & Agro Fair 2026",
      "credit": ""
    },
    "gallery": [],
    "category": "events",
    "tags": [
      "events",
      "Culture & Trade"
    ],
    "author": "",
    "eventDate": "2026-12-12T09:00:00",
    "location": {
      "name": "Mahmud Ribadu Square, Jimeta"
    },
    "contact": {},
    "details": {
      "event": {
        "type": "Culture & Trade",
        "startDate": "2026-12-12T09:00:00",
        "endDate": "2026-12-14",
        "durationDays": 3,
        "venue": "Mahmud Ribadu Square, Jimeta",
        "price": "Free",
        "host": "Adamawa State Ministry of Commerce",
        "agenda": [
          {
            "day": 1,
            "time": "09:00",
            "title": "Opening durbar & royal procession",
            "type": "Culture"
          },
          {
            "day": 1,
            "time": "11:00",
            "title": "Agro exhibition opens",
            "type": "Trade"
          },
          {
            "day": 1,
            "time": "15:00",
            "title": "Traditional wrestling finals",
            "type": "Sport"
          },
          {
            "day": 2,
            "time": "10:00",
            "title": "Farmers' forum: Benue irrigation",
            "type": "Talk"
          },
          {
            "day": 2,
            "time": "14:00",
            "title": "Cooking contest — kunu & masa",
            "type": "Food"
          },
          {
            "day": 2,
            "time": "19:00",
            "title": "Night of music: Fulfulde & Hausa stars",
            "type": "Music"
          },
          {
            "day": 3,
            "time": "10:00",
            "title": "Youth agri-tech pitches",
            "type": "Tech"
          },
          {
            "day": 3,
            "time": "16:00",
            "title": "Awards & closing ceremony",
            "type": "Ceremony"
          }
        ],
        "speakers": [
          {
            "name": "HRH Lamido Representative",
            "role": "Royal guest",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Hajiya Aisha Umar",
            "role": "WFC Chair",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Musa Abdullahi",
            "role": "AYV Director",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "faq": [
          {
            "question": "Is entry free?",
            "answer": "Yes, entry is free for all. Some exhibitor stands require registration."
          },
          {
            "question": "Is there parking?",
            "answer": "Parking is available at the Federal Secretariat with shuttle buses."
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "yola-tech-summit",
    "title": {
      "en": "Yola Tech Summit 2026"
    },
    "excerpt": {
      "en": "The North-East's gathering for developers, founders and students — talks, workshops and a ₦10m startup pitch competition."
    },
    "summary": {
      "en": "The North-East's gathering for developers, founders and students — talks, workshops and a ₦10m startup pitch competition."
    },
    "body": {
      "en": "The North-East's gathering for developers, founders and students — talks, workshops and a ₦10m startup pitch competition."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1600&q=75",
      "alt": "Yola Tech Summit 2026",
      "credit": ""
    },
    "gallery": [],
    "category": "events",
    "tags": [
      "events",
      "Technology"
    ],
    "author": "",
    "eventDate": "2026-11-28T09:00:00",
    "location": {
      "name": "MAU Yola Auditorium, Girei Road"
    },
    "contact": {},
    "details": {
      "event": {
        "type": "Technology",
        "startDate": "2026-11-28T09:00:00",
        "endDate": "2026-11-29",
        "durationDays": 2,
        "venue": "MAU Yola Auditorium, Girei Road",
        "price": "₦2,000",
        "host": "MAU Tech Hub",
        "agenda": [
          {
            "day": 1,
            "time": "09:00",
            "title": "Keynote: Building from Yola",
            "type": "Keynote"
          },
          {
            "day": 1,
            "time": "11:00",
            "title": "Workshop: AI for local business",
            "type": "Workshop"
          },
          {
            "day": 1,
            "time": "14:00",
            "title": "Panel: Funding in the North-East",
            "type": "Panel"
          },
          {
            "day": 2,
            "time": "10:00",
            "title": "Startup pitch competition",
            "type": "Pitch"
          },
          {
            "day": 2,
            "time": "15:00",
            "title": "Demo day & networking",
            "type": "Social"
          }
        ],
        "speakers": [
          {
            "name": "Ibrahim Danjuma",
            "role": "Tech Hub Lead",
            "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Hauwa Bello",
            "role": "Founder, YolaPay",
            "image": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Daniel Yakubu",
            "role": "Investor",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "faq": [
          {
            "question": "Do students pay?",
            "answer": "Students with valid ID enter free."
          },
          {
            "question": "Will talks be recorded?",
            "answer": "Yes, recordings will be posted on the Hub's page."
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "heritage-lecture",
    "title": {
      "en": "Lamido Palace Heritage Lecture & Exhibition"
    },
    "excerpt": {
      "en": "An evening lecture on the 200-year history of the Fombina Emirate, with a rare exhibition of manuscripts and royal regalia."
    },
    "summary": {
      "en": "An evening lecture on the 200-year history of the Fombina Emirate, with a rare exhibition of manuscripts and royal regalia."
    },
    "body": {
      "en": "An evening lecture on the 200-year history of the Fombina Emirate, with a rare exhibition of manuscripts and royal regalia."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1600&q=75",
      "alt": "Lamido Palace Heritage Lecture & Exhibition",
      "credit": ""
    },
    "gallery": [],
    "category": "events",
    "tags": [
      "events",
      "History & Heritage"
    ],
    "author": "",
    "eventDate": "2027-01-17T16:00:00",
    "location": {
      "name": "Lamido's Palace, Yola Town"
    },
    "contact": {},
    "details": {
      "event": {
        "type": "History & Heritage",
        "startDate": "2027-01-17T16:00:00",
        "endDate": "2027-01-17",
        "durationDays": 1,
        "venue": "Lamido's Palace, Yola Town",
        "price": "Free (RSVP)",
        "host": "Adamawa Emirate Council",
        "agenda": [
          {
            "day": 1,
            "time": "16:00",
            "title": "Exhibition opens",
            "type": "Exhibition"
          },
          {
            "day": 1,
            "time": "17:30",
            "title": "Lecture: Modibbo Adama & Fombina",
            "type": "Lecture"
          },
          {
            "day": 1,
            "time": "19:00",
            "title": "Q&A and reception",
            "type": "Social"
          }
        ],
        "speakers": [
          {
            "name": "Prof. Aliyu Bello",
            "role": "Historian, MAU",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=75"
          },
          {
            "name": "Dr Ruth Adamu",
            "role": "Curator",
            "image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=75"
          }
        ],
        "faq": [
          {
            "question": "What should I wear?",
            "answer": "Modest traditional or formal attire is encouraged."
          }
        ]
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "yola-green-belt",
    "title": {
      "en": "Greater Yola Reforestation & Green Belt Project"
    },
    "excerpt": {
      "en": "Planting a 40 km ring of native trees around Yola to fight desertification, cool the city and protect farmland."
    },
    "summary": {
      "en": "Planting a 40 km ring of native trees around Yola to fight desertification, cool the city and protect farmland."
    },
    "body": {
      "en": "Planting a 40 km ring of native trees around Yola to fight desertification, cool the city and protect farmland."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1600&q=75",
      "alt": "Greater Yola Reforestation & Green Belt Project",
      "credit": ""
    },
    "gallery": [],
    "category": "sustainable-initiatives",
    "tags": [
      "sustainable-initiatives",
      "Climate & Land"
    ],
    "author": "",
    "location": {},
    "contact": {},
    "details": {
      "initiative": {
        "type": "Climate & Land",
        "lead": "Ministry of Environment, Adamawa State",
        "sdgs": [
          13,
          15,
          11
        ],
        "progress": 62,
        "kpis": [
          {
            "icon": "fa-tree",
            "value": "248,000",
            "label": "Trees planted"
          },
          {
            "icon": "fa-users",
            "value": "5,300",
            "label": "Volunteers"
          },
          {
            "icon": "fa-smog",
            "value": "3,100 t",
            "label": "CO₂ absorbed / yr"
          },
          {
            "icon": "fa-map",
            "value": "1,240 ha",
            "label": "Land restored"
          }
        ],
        "targets": [
          {
            "label": "Trees planted",
            "current": 248,
            "target": 400
          },
          {
            "label": "Schools enrolled",
            "current": 86,
            "target": 120
          },
          {
            "label": "Community nurseries",
            "current": 14,
            "target": 20
          }
        ],
        "phases": [
          {
            "title": "Nursery set-up",
            "date": "Mar 2025",
            "status": "done"
          },
          {
            "title": "Phase 1: Girei axis",
            "date": "Jul 2025",
            "status": "done"
          },
          {
            "title": "Phase 2: Numan Road",
            "date": "Jul 2026",
            "status": "now"
          },
          {
            "title": "Phase 3: Mubi Road",
            "date": "2027",
            "status": ""
          }
        ],
        "partners": [
          "UNDP",
          "ADSEMA",
          "MAU Yola",
          "Great Green Wall"
        ],
        "beforeImage": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=75",
        "afterImage": "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1200&q=75"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "jimeta-solar-grid",
    "title": {
      "en": "Jimeta Central Market Solar Mini-Grid"
    },
    "excerpt": {
      "en": "A 1.2 MW solar and battery system giving 3,800 traders reliable power and cutting generator fumes in the market."
    },
    "summary": {
      "en": "A 1.2 MW solar and battery system giving 3,800 traders reliable power and cutting generator fumes in the market."
    },
    "body": {
      "en": "A 1.2 MW solar and battery system giving 3,800 traders reliable power and cutting generator fumes in the market."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1600&q=75",
      "alt": "Jimeta Central Market Solar Mini-Grid",
      "credit": ""
    },
    "gallery": [],
    "category": "sustainable-initiatives",
    "tags": [
      "sustainable-initiatives",
      "Clean Energy"
    ],
    "author": "",
    "location": {},
    "contact": {},
    "details": {
      "initiative": {
        "type": "Clean Energy",
        "lead": "Rural Electrification Agency × YEDC",
        "sdgs": [
          7,
          11,
          13
        ],
        "progress": 88,
        "kpis": [
          {
            "icon": "fa-solar-panel",
            "value": "1.2 MW",
            "label": "Solar capacity"
          },
          {
            "icon": "fa-store",
            "value": "3,800",
            "label": "Shops powered"
          },
          {
            "icon": "fa-gas-pump",
            "value": "₦410m",
            "label": "Fuel saved / yr"
          },
          {
            "icon": "fa-clock",
            "value": "22 hrs",
            "label": "Daily supply"
          }
        ],
        "targets": [
          {
            "label": "Shops connected",
            "current": 3800,
            "target": 4300
          },
          {
            "label": "Battery storage (MWh)",
            "current": 2.4,
            "target": 3
          },
          {
            "label": "Generators retired",
            "current": 1150,
            "target": 1500
          }
        ],
        "phases": [
          {
            "title": "Feasibility",
            "date": "Jan 2025",
            "status": "done"
          },
          {
            "title": "Panel installation",
            "date": "Oct 2025",
            "status": "done"
          },
          {
            "title": "Battery commissioning",
            "date": "Nov 2026",
            "status": "now"
          },
          {
            "title": "Expansion to Yola Main Market",
            "date": "2027",
            "status": ""
          }
        ],
        "partners": [
          "REA",
          "YEDC",
          "World Bank DARES",
          "Market Traders Assoc."
        ],
        "beforeImage": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=75",
        "afterImage": "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1200&q=75"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  },
  {
    "contentType": "bulletin",
    "slug": "benue-river-cleanup",
    "title": {
      "en": "Upper Benue River Clean-Up Coalition"
    },
    "excerpt": {
      "en": "Monthly community clean-ups and a plastics buy-back scheme keeping the Benue riverbanks clean and safe."
    },
    "summary": {
      "en": "Monthly community clean-ups and a plastics buy-back scheme keeping the Benue riverbanks clean and safe."
    },
    "body": {
      "en": "Monthly community clean-ups and a plastics buy-back scheme keeping the Benue riverbanks clean and safe."
    },
    "image": {
      "url": "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1600&q=75",
      "alt": "Upper Benue River Clean-Up Coalition",
      "credit": ""
    },
    "gallery": [],
    "category": "sustainable-initiatives",
    "tags": [
      "sustainable-initiatives",
      "Water & Waste"
    ],
    "author": "",
    "location": {},
    "contact": {},
    "details": {
      "initiative": {
        "type": "Water & Waste",
        "lead": "Yola Peace & Reconciliation Initiative + Youth Groups",
        "sdgs": [
          6,
          12,
          17
        ],
        "progress": 45,
        "kpis": [
          {
            "icon": "fa-recycle",
            "value": "86 t",
            "label": "Plastic recovered"
          },
          {
            "icon": "fa-people-carry-box",
            "value": "2,100",
            "label": "Volunteers"
          },
          {
            "icon": "fa-naira-sign",
            "value": "₦12m",
            "label": "Paid to collectors"
          },
          {
            "icon": "fa-water",
            "value": "18 km",
            "label": "Riverbank cleared"
          }
        ],
        "targets": [
          {
            "label": "Plastic recovered (t)",
            "current": 86,
            "target": 200
          },
          {
            "label": "Buy-back centres",
            "current": 3,
            "target": 8
          },
          {
            "label": "Eco-clubs",
            "current": 9,
            "target": 40
          }
        ],
        "phases": [
          {
            "title": "Coalition formed",
            "date": "Feb 2026",
            "status": "done"
          },
          {
            "title": "Buy-back centres",
            "date": "Jun 2026",
            "status": "now"
          },
          {
            "title": "School eco-clubs",
            "date": "Jan 2027",
            "status": ""
          },
          {
            "title": "Recycling plant",
            "date": "2028",
            "status": ""
          }
        ],
        "partners": [
          "NESREA",
          "Adamawa Waste Board",
          "Coca-Cola Foundation",
          "Local Youth Clubs"
        ],
        "beforeImage": "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1200&q=75",
        "afterImage": "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=75"
      }
    },
    "links": [],
    "status": "published",
    "published": true,
    "sortOrder": 0
  }
];

function extractCommunityDetailRecords() {
  return JSON.parse(JSON.stringify(COMMUNITY_DETAIL_RECORDS)).map(record => ({
    ...record,
    status: 'draft',
    published: false,
    featured: false,
    headline: false,
    tags: [...new Set([...(record.tags || []), 'demo-seed'])]
  }));
}
function decodeHtmlEntities(value) {
  return String(value || '').replace(/&(#(?:x[\da-f]+|\d+)|[a-z][a-z0-9]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const isHex = entity[1].toLowerCase() === 'x';
      const codePoint = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match;
    }

    const namedEntities = {
      amp: '&',
      apos: "'",
      gt: '>',
      lt: '<',
      nbsp: ' ',
      quot: '"'
    };
    return namedEntities[entity.toLowerCase()] || match;
  });
}

function parseAttributes(source) {
  const attributes = {};
  const matcher = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match;
  while ((match = matcher.exec(source))) {
    attributes[match[1].toLowerCase()] = decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attributes;
}

function parseHtml(source) {
  const root = { tag: '#root', attributes: {}, children: [] };
  const stack = [root];
  const tokens = String(source || '').match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g) || [];

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      const tagName = token.slice(2).match(/^\s*([^\s>]+)/)?.[1]?.toLowerCase();
      if (!tagName) continue;
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index].tag === tagName) {
          stack.length = index;
          break;
        }
      }
      continue;
    }

    if (token.startsWith('<')) {
      const tagName = token.slice(1).match(/^\s*([^\s/>]+)/)?.[1]?.toLowerCase();
      if (!tagName) continue;
      const attributesSource = token.slice(1 + token.indexOf(tagName) + tagName.length).replace(/\/?>$/, '');
      const node = { tag: tagName, attributes: parseAttributes(attributesSource), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID_ELEMENTS.has(tagName) && !/\/\s*>$/.test(token)) stack.push(node);
      continue;
    }

    stack[stack.length - 1].children.push(decodeHtmlEntities(token));
  }

  return root;
}

function walk(node) {
  const nodes = [];
  for (const child of node.children || []) {
    if (typeof child === 'string') continue;
    nodes.push(child, ...walk(child));
  }
  return nodes;
}

function classes(node) {
  return new Set(String(node.attributes.class || '').split(/\s+/).filter(Boolean));
}

function hasClass(node, className) {
  return classes(node).has(className);
}

function textContent(node) {
  return (node.children || []).map(child => (
    typeof child === 'string' ? child : textContent(child)
  )).join(' ').replace(/\s+/g, ' ').trim();
}

function firstNode(node, predicate) {
  return walk(node).find(predicate) || null;
}

function slugify(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function categoryForSection(section, index) {
  const category = section.attributes['data-category'] || '';
  if (COMMUNITY_CATEGORY_IDS.includes(category)) return category;
  if (category === 'News') return index === 0 ? 'community-announcements' : 'top-stories';
  return LEGACY_SECTION_CATEGORIES[category] || null;
}

function extractCommunityInlineRecords(source) {
  const root = parseHtml(source);
  const sections = walk(root).filter(node => hasClass(node, 'section3'));
  const records = [];

  sections.forEach((section, sectionIndex) => {
    const category = categoryForSection(section, sectionIndex);
    if (!category) return;

    const container = firstNode(section, node => (
      hasClass(node, 'news-cards-container') || hasClass(node, 'section4-container')
    ));
    if (!container) return;

    const cards = container.children.filter(node => (
      typeof node !== 'string' && (hasClass(node, 'news-card') || hasClass(node, 'section4'))
    ));
    cards.forEach((card, cardIndex) => {
      const imageNode = firstNode(card, node => node.tag === 'img');
      const titleNode = firstNode(card, node => node.tag === 'h3');
      const excerptNode = firstNode(card, node => node.tag === 'p');
      const linkNode = firstNode(card, node => node.tag === 'a');
      const imageUrl = imageNode?.attributes.src || '';
      const imageBasename = path.basename(imageUrl, path.extname(imageUrl));
      const title = titleNode ? textContent(titleNode) : `Community Announcement ${imageBasename || cardIndex + 1}`;
      const contentType = category === 'community-announcements'
        ? 'announcement'
        : category === 'top-stories' ? 'news' : 'bulletin';
      const slugBase = slugify(title);

      records.push({
        contentType,
        category,
        slug: slugBase || `${category}-${cardIndex + 1}`,
        title: { en: title },
        excerpt: { en: excerptNode ? textContent(excerptNode) : '' },
        summary: { en: excerptNode ? textContent(excerptNode) : '' },
        body: { en: '' },
        image: {
          url: imageUrl,
          alt: imageNode?.attributes.alt || ''
        },
        links: linkNode ? [{
          label: textContent(linkNode),
          url: linkNode.attributes.href || ''
        }] : [],
        status: 'published',
        published: true,
        sortOrder: records.filter(record => record.category === category).length + 1,
        tags: [category]
      });
    });
  });

  const slugs = new Set();
  for (const record of records) {
    if (slugs.has(record.slug)) throw new Error(`Duplicate community card slug: ${record.slug}`);
    slugs.add(record.slug);
  }

  return records;
}

module.exports = { extractCommunityInlineRecords, extractCommunityDetailRecords };
