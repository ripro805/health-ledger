import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

const rawData = `1	CBC (Cell Counter)	500
2	TPSA	1400
3	Electrolytes	1200
4	S. Albumin	600
5	Hb	200
6	S. Lipase	1400
7	Platelet Count	400
8	T3	1200
9	T4	1200
10	TSH	1200
11	BT & CT	200
12	Blood Glucose	100
13	Blood Urea	400
14	S. Bilirubin (Total)	400
15	SGPT	500
16	S. Cholesterol	400
17	S. Uric Acid	500
18	S. Calcium	1000
19	Lipid Profile	1000
20	HCV	500
21	HIV	500
22	HBsAg	400
23	S. Creatinine	400
24	VDRL	400
25	ASO Titre (Quantitative)	800
26	RA Test (Quantitative)	800
27	CRP (Quantitative)	800
28	Widal Test	500
29	Triple/Febrile Antigens	1000
30	Pregnancy Test	100
31	Blood Grouping & RHF	100
32	S. Amylase	1000
33	Semen Analysis	400
34	Urine R/E	200
35	Urine Sugar	100
36	Urine Albumin	100
37	Stool R/E	300
38	H-Pylori Antibody	600
39	HbA1c	1200
40	Prothrombin Time (P.T)	1000
41	Anti CCP Antibody	2000
42	Malaria Parasite (ICT)	500
43	FT3	1400
44	FT4	1400
45	S. Iron Profile	3000
46	Hb-Electrophoresis	2000
47	Troponin-I	1400
48	S. IgE (Total)	1400
49	S. Prolactin	1200
50	ECG (12 Channel)	300
51	Blood C/S	1500
52	Urine C/S	800
53	Stool C/S	800
54	PBF	800
55	S. Testosterone	1500
56	FSH	1400
57	Anti-Tg Ab	2000
58	Anti-TPO Ab	2000
59	HBsAg (ELISA)	1400
60	Anti HCV (ELISA)	2500
61	Vitamin D (Total)	3000
62	Vitamin B12	3000
63	LH	1400
64	S. Ferritin	1400
65	USG of Whole Abdomen	700
66	USG of Lower Abdomen	600
67	USG of Pregnancy Profile	600
68	USG of Breast (Single)	600
69	USG of Breast (Both)	700
70	USG of Scrotum (Both)	700
71	USG of KUB	600
72	X-Ray KUB with Report	550
73	PNS OM View with Report	500
74	PNS Both Views with Report	550
75	Cervical Spine B/V with Report	700
76	Lumber Spine B/V with Report	700
77	Thoracic Spine B/V with Report	700
78	Skull B/V with Report	550
79	Chest P/A Views with Report	550
80	Shoulder Joint B/V with Report	550
81	Pelvis A/P Views with Report	550
82	Hip Joint B/V with Report	550
83	Thigh B/V with Report	550
84	Knee Joint B/V with Report	550
85	Leg B/V with Report	550
86	Foot with Ankle with Report	500
87	Foot B/V with Report	500
88	Ankle Joint B/V with Report	500
89	Arm B/V with Report	500
90	Elbow Joint B/V with Report	500
91	Forearm B/V with Report	500
92	Wrist Joint with Report	500
93	Hand B/V with Report	500`;

async function run() {
  await client.connect();

  console.log("Emptying tests table...");
  await client.query("TRUNCATE TABLE public.tests CASCADE");

  const lines = rawData.split('\n').filter(l => l.trim());
  let count = 0;

  for (const line of lines) {
    const parts = line.split('\t');
    if (parts.length >= 3) {
      const name = parts[1].trim();
      const price = parseFloat(parts[2].trim());
      
      await client.query(
        "INSERT INTO public.tests (test_name, price) VALUES ($1, $2)",
        [name, price]
      );
      count++;
    }
  }

  console.log(`Successfully seeded ${count} tests!`);
  await client.end();
}

run().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
