/**
 * Cloudflare Pages Edge Middleware for Weather Spectrum (weatherspectrum.in)
 * 
 * 1. Enforces canonical apex domain: 301 Redirect www.weatherspectrum.in -> weatherspectrum.in
 * 2. Staging & preview domain protection: 301 Redirect *.pages.dev -> weatherspectrum.in
 *    and attach 'X-Robots-Tag: noindex, nofollow'
 * 3. Blocks raw internal /functions/, legacy sitemaps, and /ads.txt with 404 and 'X-Robots-Tag: noindex, nofollow'
 * 4. Consolidates deprecated & legacy duplicate routes + city aliases with 301 Moved Permanently
 * 5. Enforces strict trailing slashes on clean directory paths
 * 6. Returns 404 + noindex on unknown city slugs instead of soft-404 SPA fallback
 * 7. Edge HTMLRewriter: Preserves pre-rendered SSR content while synchronizing canonical & metadata
 */

// <VALID_CITY_SLUGS>
const VALID_CITY_SLUGS = new Set([
  'chennai','vizag','hyderabad','bangalore','mumbai','delhi','kolkata','pune','ahmedabad','jaipur','lucknow','kochi',
  'vijayawada','guntur','nellore','kurnool','kakinada','rajahmundry','tirupati','kadapa','anantapur','vizianagaram','eluru','ongole','nandyal','machilipatnam','adoni','tenali','proddatur','chittoor','hindupur','bhimavaram','madanapalle','guntakal','srikakulam','dharmavaram','gudivada','narasaraopet','tadipatri','mangalagiri','chilakaluripet','tadepalligudem','amalapuram','palakollu','chirala','bapatla','anakapalle','kavali','gajuwaka',
  'warangal','nizamabad','karimnagar','ramagundam','khammam','mahbubnagar','nalgonda','adilabad','suryapet','miryalaguda','siddipet','jagtial','mancherial','kothagudem','nirmal','kamareddy','bodhan','palwancha','koratla','tandur','wanaparthy','gadwal','sangareddy',
  'coimbatore','madurai','tiruchirappalli','salem','tirunelveli','tiruppur','erode','vellore','thoothukudi','dindigul','thanjavur','ranipet','sivakasi','karur','udhagamandalam-ooty','hosur','nagercoil','kanchipuram','kumbakonam','cuddalore','neyveli','nagapattinam','pudukkottai','ambur','vaniyambadi','rajapalayam','tiruvannamalai','pollachi','kanyakumari','rameswaram','tambaram',
  'mysore','hubli','dharwad','mangalore','belgaum','gulbarga','davanagere','bellary','bijapur','shimoga','tumkur','raichur','bidar','hospet','gadag','hassan','bhadravati','chitradurga','udupi','kolar','mandya','chikkamagaluru','bagalkot','ranebennur','sirsi','karwar',
  'thiruvananthapuram','kozhikode','kollam','thrissur','kannur','alappuzha','kottayam','palakkad','manjeri','thalassery','ponnani','vatakara','kanhangad','munnar','wayanad-kalpetta','kasaragod',
  'nagpur','thane','nashik','kalyan','vasai','aurangabad','navi-mumbai','solapur','bhiwandi','amravati','nanded','kolhapur','ulhasnagar','sangli','malegaon','jalgaon','akola','latur','dhule','ahmednagar','chandrapur','parbhani','ichalkaranji','jalna','satara','baramati','panvel','ratnagiri','shirdi',
  'surat','vadodara','rajkot','bhavnagar','jamnagar','junagadh','gandhinagar','anand','navsari','morbi','nadiad','surendranagar','bharuch','porbandar','godhra','bhuj','ankleshwar','vapi','veraval','palanpur','valsad','mehsana','somnath','dwarka',
  'jodhpur','kota','bikaner','ajmer','udaipur','bhilwara','alwar','bharatpur','sikar','pali','sri-ganganagar','beawar','hanumangarh','jhunjhunu','chittorgarh','jaisalmer','mount-abu','pushkar',
  'kanpur','ghaziabad','agra','meerut','varanasi','allahabad-prayagraj','bareilly','aligarh','moradabad','saharanpur','gorakhpur','noida','firozabad','jhansi','muzaffarnagar','mathura','ayodhya','rampur','shahjahanpur','farrukhabad','hapur','etawah','mirzapur','bulandshahr','raebareli','sitapur','jaunpur','lakhimpur','banda',
  'patna','gaya','bhagalpur','muzaffarpur','purnia','darbhanga','bihar-sharif','arrah','begusarai','katihar','munger','chhapra','ranchi','jamshedpur','dhanbad','bokaro','deoghar','hazaribagh',
  'howrah','durgapur','asansol','siliguri','kharagpur','haldia','bardhaman','malda','darjeeling','bhubaneswar','cuttack','rourkela','berhampur','sambalpur','puri','balasore','paradip',
  'indore','bhopal','jabalpur','gwalior','ujjain','sagar','dewas','satna','ratlam','rewa','katni','singrauli','burhanpur','khandwa','raipur','bhilai','bilaspur','korba',
  'ludhiana','amritsar','jalandhar','patiala','bathinda','mohali','pathankot','chandigarh','faridabad','gurgaon-gurugram','panipat','ambala','yamunanagar','rohtak','hisar','karnal','sonipat',
  'dehradun','haridwar','roorkee','haldwani','rishikesh','nainital','shimla','dharamshala','manali','solan','mandi','kullu','srinagar','jammu','anantnag','leh',
  'guwahati','silchar','dibrugarh','jorhat','nagaon','tezpur','agartala','imphal','shillong','aizawl','dimapur','kohima','gangtok','itanagar',
  'panaji','margao','vasco-da-gama','puducherry','karaikal','port-blair'
]);
// </VALID_CITY_SLUGS>

// <CITY_META>
const CITY_META = {
  "chennai": ["Chennai","Tamil Nadu",13.0827,80.2707],
  "vizag": ["Vizag","Andhra Pradesh",17.6868,83.2185],
  "hyderabad": ["Hyderabad","Telangana",17.385,78.4867],
  "bangalore": ["Bangalore","Karnataka",12.9716,77.5946],
  "mumbai": ["Mumbai","Maharashtra",19.076,72.8777],
  "delhi": ["Delhi","Delhi",28.7041,77.1025],
  "kolkata": ["Kolkata","West Bengal",22.5726,88.3639],
  "pune": ["Pune","Maharashtra",18.5204,73.8567],
  "ahmedabad": ["Ahmedabad","Gujarat",23.0225,72.5714],
  "jaipur": ["Jaipur","Rajasthan",26.9124,75.7873],
  "lucknow": ["Lucknow","Uttar Pradesh",26.8467,80.9462],
  "kochi": ["Kochi","Kerala",9.9312,76.2673],
  "vijayawada": ["Vijayawada","Andhra Pradesh",16.5062,80.648],
  "guntur": ["Guntur","Andhra Pradesh",16.3067,80.4365],
  "nellore": ["Nellore","Andhra Pradesh",14.4426,79.9865],
  "kurnool": ["Kurnool","Andhra Pradesh",15.8281,78.0373],
  "kakinada": ["Kakinada","Andhra Pradesh",16.9891,82.2475],
  "rajahmundry": ["Rajahmundry","Andhra Pradesh",17.0005,81.804],
  "tirupati": ["Tirupati","Andhra Pradesh",13.6288,79.4192],
  "kadapa": ["Kadapa","Andhra Pradesh",14.4673,78.8242],
  "anantapur": ["Anantapur","Andhra Pradesh",14.6819,77.6006],
  "vizianagaram": ["Vizianagaram","Andhra Pradesh",18.1067,83.3956],
  "eluru": ["Eluru","Andhra Pradesh",16.7107,81.0952],
  "ongole": ["Ongole","Andhra Pradesh",15.5057,80.0499],
  "nandyal": ["Nandyal","Andhra Pradesh",15.4886,78.4836],
  "machilipatnam": ["Machilipatnam","Andhra Pradesh",16.1875,81.1389],
  "adoni": ["Adoni","Andhra Pradesh",15.6322,77.2728],
  "tenali": ["Tenali","Andhra Pradesh",16.2437,80.64],
  "proddatur": ["Proddatur","Andhra Pradesh",14.7508,78.552],
  "chittoor": ["Chittoor","Andhra Pradesh",13.2172,79.1003],
  "hindupur": ["Hindupur","Andhra Pradesh",13.829,77.493],
  "bhimavaram": ["Bhimavaram","Andhra Pradesh",16.5449,81.5212],
  "madanapalle": ["Madanapalle","Andhra Pradesh",13.556,78.501],
  "guntakal": ["Guntakal","Andhra Pradesh",15.1667,77.3667],
  "srikakulam": ["Srikakulam","Andhra Pradesh",18.2949,83.8938],
  "dharmavaram": ["Dharmavaram","Andhra Pradesh",14.4142,77.7126],
  "gudivada": ["Gudivada","Andhra Pradesh",16.441,80.9926],
  "narasaraopet": ["Narasaraopet","Andhra Pradesh",16.236,80.054],
  "tadipatri": ["Tadipatri","Andhra Pradesh",14.91,78.01],
  "mangalagiri": ["Mangalagiri","Andhra Pradesh",16.43,80.57],
  "chilakaluripet": ["Chilakaluripet","Andhra Pradesh",16.0892,80.1672],
  "tadepalligudem": ["Tadepalligudem","Andhra Pradesh",16.814,81.5268],
  "amalapuram": ["Amalapuram","Andhra Pradesh",16.5787,82.0061],
  "palakollu": ["Palakollu","Andhra Pradesh",16.5333,81.7333],
  "chirala": ["Chirala","Andhra Pradesh",15.8246,80.3522],
  "bapatla": ["Bapatla","Andhra Pradesh",15.9042,80.4674],
  "anakapalle": ["Anakapalle","Andhra Pradesh",17.6896,83.0024],
  "kavali": ["Kavali","Andhra Pradesh",14.9132,79.9927],
  "gajuwaka": ["Gajuwaka","Andhra Pradesh",17.69,83.21],
  "warangal": ["Warangal","Telangana",17.9784,79.6],
  "nizamabad": ["Nizamabad","Telangana",18.6725,78.0941],
  "karimnagar": ["Karimnagar","Telangana",18.4386,79.1288],
  "ramagundam": ["Ramagundam","Telangana",18.7551,79.4741],
  "khammam": ["Khammam","Telangana",17.2473,80.1514],
  "mahbubnagar": ["Mahbubnagar","Telangana",16.7488,78.0035],
  "nalgonda": ["Nalgonda","Telangana",17.0577,79.2684],
  "adilabad": ["Adilabad","Telangana",19.6641,78.532],
  "suryapet": ["Suryapet","Telangana",17.1439,79.6239],
  "miryalaguda": ["Miryalaguda","Telangana",16.8711,79.5631],
  "siddipet": ["Siddipet","Telangana",18.1018,78.852],
  "jagtial": ["Jagtial","Telangana",18.7967,78.9142],
  "mancherial": ["Mancherial","Telangana",18.8679,79.4639],
  "kothagudem": ["Kothagudem","Telangana",17.5528,80.619],
  "nirmal": ["Nirmal","Telangana",19.0964,78.3429],
  "kamareddy": ["Kamareddy","Telangana",18.3219,78.3394],
  "bodhan": ["Bodhan","Telangana",18.66,77.89],
  "palwancha": ["Palwancha","Telangana",17.59,80.7],
  "koratla": ["Koratla","Telangana",18.82,78.71],
  "tandur": ["Tandur","Telangana",17.26,77.58],
  "wanaparthy": ["Wanaparthy","Telangana",16.36,78.06],
  "gadwal": ["Gadwal","Telangana",16.23,77.8],
  "sangareddy": ["Sangareddy","Telangana",17.6194,78.0814],
  "coimbatore": ["Coimbatore","Tamil Nadu",11.0168,76.9558],
  "madurai": ["Madurai","Tamil Nadu",9.9252,78.1198],
  "tiruchirappalli": ["Tiruchirappalli","Tamil Nadu",10.7905,78.7047],
  "salem": ["Salem","Tamil Nadu",11.6643,78.146],
  "tirunelveli": ["Tirunelveli","Tamil Nadu",8.7139,77.7567],
  "tiruppur": ["Tiruppur","Tamil Nadu",11.1085,77.3411],
  "erode": ["Erode","Tamil Nadu",11.341,77.7172],
  "vellore": ["Vellore","Tamil Nadu",12.9165,79.1325],
  "thoothukudi": ["Thoothukudi","Tamil Nadu",8.7642,78.1348],
  "dindigul": ["Dindigul","Tamil Nadu",10.3673,77.9803],
  "thanjavur": ["Thanjavur","Tamil Nadu",10.787,79.1378],
  "ranipet": ["Ranipet","Tamil Nadu",12.9272,79.333],
  "sivakasi": ["Sivakasi","Tamil Nadu",9.4533,77.7977],
  "karur": ["Karur","Tamil Nadu",10.9601,78.0766],
  "udhagamandalam-ooty": ["Udhagamandalam (Ooty)","Tamil Nadu",11.4102,76.695],
  "hosur": ["Hosur","Tamil Nadu",12.7409,77.8253],
  "nagercoil": ["Nagercoil","Tamil Nadu",8.1833,77.4119],
  "kanchipuram": ["Kanchipuram","Tamil Nadu",12.8342,79.7036],
  "kumbakonam": ["Kumbakonam","Tamil Nadu",10.9602,79.3845],
  "cuddalore": ["Cuddalore","Tamil Nadu",11.748,79.7714],
  "neyveli": ["Neyveli","Tamil Nadu",11.6033,79.4862],
  "nagapattinam": ["Nagapattinam","Tamil Nadu",10.7672,79.8449],
  "pudukkottai": ["Pudukkottai","Tamil Nadu",10.3797,78.8208],
  "ambur": ["Ambur","Tamil Nadu",12.7904,78.7166],
  "vaniyambadi": ["Vaniyambadi","Tamil Nadu",12.6825,78.62],
  "rajapalayam": ["Rajapalayam","Tamil Nadu",9.453,77.554],
  "tiruvannamalai": ["Tiruvannamalai","Tamil Nadu",12.2253,79.0747],
  "pollachi": ["Pollachi","Tamil Nadu",10.6609,77.0048],
  "kanyakumari": ["Kanyakumari","Tamil Nadu",8.0883,77.5385],
  "rameswaram": ["Rameswaram","Tamil Nadu",9.2876,79.3129],
  "tambaram": ["Tambaram","Tamil Nadu",12.9249,80.1],
  "mysore": ["Mysore","Karnataka",12.2958,76.6394],
  "hubli": ["Hubli","Karnataka",15.3647,75.124],
  "dharwad": ["Dharwad","Karnataka",15.4589,75.0078],
  "mangalore": ["Mangalore","Karnataka",12.9141,74.856],
  "belgaum": ["Belgaum","Karnataka",15.8497,74.4977],
  "gulbarga": ["Gulbarga","Karnataka",17.3297,76.8343],
  "davanagere": ["Davanagere","Karnataka",14.4644,75.9218],
  "bellary": ["Bellary","Karnataka",15.1394,76.9214],
  "bijapur": ["Bijapur","Karnataka",16.8302,75.71],
  "shimoga": ["Shimoga","Karnataka",13.9299,75.5681],
  "tumkur": ["Tumkur","Karnataka",13.3379,77.1006],
  "raichur": ["Raichur","Karnataka",16.212,77.3439],
  "bidar": ["Bidar","Karnataka",17.9104,77.5199],
  "hospet": ["Hospet","Karnataka",15.2689,76.3909],
  "gadag": ["Gadag","Karnataka",15.431,75.6358],
  "hassan": ["Hassan","Karnataka",13.0072,76.103],
  "bhadravati": ["Bhadravati","Karnataka",13.84,75.7],
  "chitradurga": ["Chitradurga","Karnataka",14.23,76.4],
  "udupi": ["Udupi","Karnataka",13.3409,74.7421],
  "kolar": ["Kolar","Karnataka",13.1367,78.1292],
  "mandya": ["Mandya","Karnataka",12.52,76.9],
  "chikkamagaluru": ["Chikkamagaluru","Karnataka",13.3161,75.772],
  "bagalkot": ["Bagalkot","Karnataka",16.18,75.7],
  "ranebennur": ["Ranebennur","Karnataka",14.62,75.62],
  "sirsi": ["Sirsi","Karnataka",14.6195,74.8354],
  "karwar": ["Karwar","Karnataka",14.8185,74.1306],
  "thiruvananthapuram": ["Thiruvananthapuram","Kerala",8.5241,76.9366],
  "kozhikode": ["Kozhikode","Kerala",11.2588,75.7804],
  "kollam": ["Kollam","Kerala",8.8932,76.6141],
  "thrissur": ["Thrissur","Kerala",10.5276,76.2144],
  "kannur": ["Kannur","Kerala",11.8745,75.3704],
  "alappuzha": ["Alappuzha","Kerala",9.4981,76.3388],
  "kottayam": ["Kottayam","Kerala",9.5916,76.5222],
  "palakkad": ["Palakkad","Kerala",10.7867,76.6548],
  "manjeri": ["Manjeri","Kerala",11.12,76.12],
  "thalassery": ["Thalassery","Kerala",11.75,75.49],
  "ponnani": ["Ponnani","Kerala",10.77,75.93],
  "vatakara": ["Vatakara","Kerala",11.6,75.58],
  "kanhangad": ["Kanhangad","Kerala",12.31,75.09],
  "munnar": ["Munnar","Kerala",10.0889,77.0595],
  "wayanad-kalpetta": ["Wayanad (Kalpetta)","Kerala",11.6103,76.0827],
  "kasaragod": ["Kasaragod","Kerala",12.4996,74.9869],
  "nagpur": ["Nagpur","Maharashtra",21.1458,79.0882],
  "thane": ["Thane","Maharashtra",19.2183,72.9781],
  "nashik": ["Nashik","Maharashtra",19.9975,73.7898],
  "kalyan": ["Kalyan","Maharashtra",19.2437,73.1355],
  "vasai": ["Vasai","Maharashtra",19.4913,72.8054],
  "aurangabad": ["Aurangabad","Maharashtra",19.8762,75.3433],
  "navi-mumbai": ["Navi Mumbai","Maharashtra",19.033,73.0297],
  "solapur": ["Solapur","Maharashtra",17.6599,75.9064],
  "bhiwandi": ["Bhiwandi","Maharashtra",19.2813,73.0626],
  "amravati": ["Amravati","Maharashtra",20.9374,77.7796],
  "nanded": ["Nanded","Maharashtra",19.1383,77.321],
  "kolhapur": ["Kolhapur","Maharashtra",16.705,74.2433],
  "ulhasnagar": ["Ulhasnagar","Maharashtra",19.2215,73.1645],
  "sangli": ["Sangli","Maharashtra",16.8524,74.5815],
  "malegaon": ["Malegaon","Maharashtra",20.5539,74.5288],
  "jalgaon": ["Jalgaon","Maharashtra",21.0077,75.5626],
  "akola": ["Akola","Maharashtra",20.7002,77.0082],
  "latur": ["Latur","Maharashtra",18.4088,76.5604],
  "dhule": ["Dhule","Maharashtra",20.9042,74.7749],
  "ahmednagar": ["Ahmednagar","Maharashtra",19.0948,74.748],
  "chandrapur": ["Chandrapur","Maharashtra",19.9615,79.2961],
  "parbhani": ["Parbhani","Maharashtra",19.2608,76.7748],
  "ichalkaranji": ["Ichalkaranji","Maharashtra",16.6924,74.4594],
  "jalna": ["Jalna","Maharashtra",19.841,75.8864],
  "satara": ["Satara","Maharashtra",17.6805,74.0183],
  "baramati": ["Baramati","Maharashtra",18.1513,74.5768],
  "panvel": ["Panvel","Maharashtra",18.9894,73.1175],
  "ratnagiri": ["Ratnagiri","Maharashtra",16.9902,73.312],
  "shirdi": ["Shirdi","Maharashtra",19.7645,74.4762],
  "surat": ["Surat","Gujarat",21.1702,72.8311],
  "vadodara": ["Vadodara","Gujarat",22.3072,73.1812],
  "rajkot": ["Rajkot","Gujarat",22.3039,70.8022],
  "bhavnagar": ["Bhavnagar","Gujarat",21.7645,72.1519],
  "jamnagar": ["Jamnagar","Gujarat",22.4707,70.0577],
  "junagadh": ["Junagadh","Gujarat",21.5222,70.4579],
  "gandhinagar": ["Gandhinagar","Gujarat",23.2156,72.6369],
  "anand": ["Anand","Gujarat",22.5645,72.9289],
  "navsari": ["Navsari","Gujarat",20.95,72.93],
  "morbi": ["Morbi","Gujarat",22.81,70.83],
  "nadiad": ["Nadiad","Gujarat",22.69,72.86],
  "surendranagar": ["Surendranagar","Gujarat",22.72,71.63],
  "bharuch": ["Bharuch","Gujarat",21.7,72.97],
  "porbandar": ["Porbandar","Gujarat",21.6417,69.6293],
  "godhra": ["Godhra","Gujarat",22.775,73.614],
  "bhuj": ["Bhuj","Gujarat",23.242,69.6669],
  "ankleshwar": ["Ankleshwar","Gujarat",21.6264,73.0153],
  "vapi": ["Vapi","Gujarat",20.3709,72.9106],
  "veraval": ["Veraval","Gujarat",20.9,70.37],
  "palanpur": ["Palanpur","Gujarat",24.17,72.43],
  "valsad": ["Valsad","Gujarat",20.61,72.93],
  "mehsana": ["Mehsana","Gujarat",23.6,72.4],
  "somnath": ["Somnath","Gujarat",20.888,70.4012],
  "dwarka": ["Dwarka","Gujarat",22.2442,68.9685],
  "jodhpur": ["Jodhpur","Rajasthan",26.2389,73.0243],
  "kota": ["Kota","Rajasthan",25.2138,75.8648],
  "bikaner": ["Bikaner","Rajasthan",28.0229,73.3119],
  "ajmer": ["Ajmer","Rajasthan",26.4499,74.6399],
  "udaipur": ["Udaipur","Rajasthan",24.5854,73.7125],
  "bhilwara": ["Bhilwara","Rajasthan",25.3407,74.6313],
  "alwar": ["Alwar","Rajasthan",27.553,76.6346],
  "bharatpur": ["Bharatpur","Rajasthan",27.2173,77.49],
  "sikar": ["Sikar","Rajasthan",27.6094,75.1398],
  "pali": ["Pali","Rajasthan",25.7711,73.3234],
  "sri-ganganagar": ["Sri Ganganagar","Rajasthan",29.9038,73.8772],
  "beawar": ["Beawar","Rajasthan",26.1,74.32],
  "hanumangarh": ["Hanumangarh","Rajasthan",29.58,74.32],
  "jhunjhunu": ["Jhunjhunu","Rajasthan",28.13,75.4],
  "chittorgarh": ["Chittorgarh","Rajasthan",24.8887,74.6269],
  "jaisalmer": ["Jaisalmer","Rajasthan",26.9157,70.9083],
  "mount-abu": ["Mount Abu","Rajasthan",24.5926,72.7156],
  "pushkar": ["Pushkar","Rajasthan",26.4897,74.5511],
  "kanpur": ["Kanpur","Uttar Pradesh",26.4499,80.3319],
  "ghaziabad": ["Ghaziabad","Uttar Pradesh",28.6692,77.4538],
  "agra": ["Agra","Uttar Pradesh",27.1767,78.0081],
  "meerut": ["Meerut","Uttar Pradesh",28.9845,77.7064],
  "varanasi": ["Varanasi","Uttar Pradesh",25.3176,82.9739],
  "allahabad-prayagraj": ["Allahabad (Prayagraj)","Uttar Pradesh",25.4358,81.8463],
  "bareilly": ["Bareilly","Uttar Pradesh",28.367,79.4304],
  "aligarh": ["Aligarh","Uttar Pradesh",27.8974,78.088],
  "moradabad": ["Moradabad","Uttar Pradesh",28.8326,78.7733],
  "saharanpur": ["Saharanpur","Uttar Pradesh",29.968,77.5552],
  "gorakhpur": ["Gorakhpur","Uttar Pradesh",26.7606,83.3732],
  "noida": ["Noida","Uttar Pradesh",28.5355,77.391],
  "firozabad": ["Firozabad","Uttar Pradesh",27.1592,78.3957],
  "jhansi": ["Jhansi","Uttar Pradesh",25.4484,78.5685],
  "muzaffarnagar": ["Muzaffarnagar","Uttar Pradesh",29.4727,77.7085],
  "mathura": ["Mathura","Uttar Pradesh",27.4924,77.6737],
  "ayodhya": ["Ayodhya","Uttar Pradesh",26.7922,82.1998],
  "rampur": ["Rampur","Uttar Pradesh",28.81,79.03],
  "shahjahanpur": ["Shahjahanpur","Uttar Pradesh",27.88,79.91],
  "farrukhabad": ["Farrukhabad","Uttar Pradesh",27.38,79.58],
  "hapur": ["Hapur","Uttar Pradesh",28.73,77.78],
  "etawah": ["Etawah","Uttar Pradesh",26.77,79.02],
  "mirzapur": ["Mirzapur","Uttar Pradesh",25.15,82.58],
  "bulandshahr": ["Bulandshahr","Uttar Pradesh",28.4,77.85],
  "raebareli": ["Raebareli","Uttar Pradesh",26.23,81.24],
  "sitapur": ["Sitapur","Uttar Pradesh",27.57,80.68],
  "jaunpur": ["Jaunpur","Uttar Pradesh",25.75,82.68],
  "lakhimpur": ["Lakhimpur","Uttar Pradesh",27.95,80.78],
  "banda": ["Banda","Uttar Pradesh",25.48,80.33],
  "patna": ["Patna","Bihar",25.5941,85.1376],
  "gaya": ["Gaya","Bihar",24.7914,85.0002],
  "bhagalpur": ["Bhagalpur","Bihar",25.2425,86.9842],
  "muzaffarpur": ["Muzaffarpur","Bihar",26.1209,85.3647],
  "purnia": ["Purnia","Bihar",25.7771,87.4753],
  "darbhanga": ["Darbhanga","Bihar",26.1542,85.8918],
  "bihar-sharif": ["Bihar Sharif","Bihar",25.1982,85.5149],
  "arrah": ["Arrah","Bihar",25.556,84.6603],
  "begusarai": ["Begusarai","Bihar",25.4182,86.1272],
  "katihar": ["Katihar","Bihar",25.5396,87.5714],
  "munger": ["Munger","Bihar",25.3757,86.4744],
  "chhapra": ["Chhapra","Bihar",25.7848,84.7274],
  "ranchi": ["Ranchi","Jharkhand",23.3441,85.3096],
  "jamshedpur": ["Jamshedpur","Jharkhand",22.8046,86.2029],
  "dhanbad": ["Dhanbad","Jharkhand",23.7957,86.4304],
  "bokaro": ["Bokaro","Jharkhand",23.6693,86.1511],
  "deoghar": ["Deoghar","Jharkhand",24.4826,86.7001],
  "hazaribagh": ["Hazaribagh","Jharkhand",23.9925,85.3637],
  "howrah": ["Howrah","West Bengal",22.5958,88.2636],
  "durgapur": ["Durgapur","West Bengal",23.5204,87.3119],
  "asansol": ["Asansol","West Bengal",23.688,86.9661],
  "siliguri": ["Siliguri","West Bengal",26.7271,88.3953],
  "kharagpur": ["Kharagpur","West Bengal",22.34,87.32],
  "haldia": ["Haldia","West Bengal",22.0667,88.0667],
  "bardhaman": ["Bardhaman","West Bengal",23.2324,87.8615],
  "malda": ["Malda","West Bengal",25.0108,88.1411],
  "darjeeling": ["Darjeeling","West Bengal",27.041,88.2663],
  "bhubaneswar": ["Bhubaneswar","Odisha",20.2961,85.8245],
  "cuttack": ["Cuttack","Odisha",20.4625,85.883],
  "rourkela": ["Rourkela","Odisha",22.2604,84.8536],
  "berhampur": ["Berhampur","Odisha",19.315,84.7941],
  "sambalpur": ["Sambalpur","Odisha",21.4669,83.9812],
  "puri": ["Puri","Odisha",19.8135,85.8312],
  "balasore": ["Balasore","Odisha",21.4934,86.9135],
  "paradip": ["Paradip","Odisha",20.3165,86.6114],
  "indore": ["Indore","Madhya Pradesh",22.7196,75.8577],
  "bhopal": ["Bhopal","Madhya Pradesh",23.2599,77.4126],
  "jabalpur": ["Jabalpur","Madhya Pradesh",23.1599,79.912],
  "gwalior": ["Gwalior","Madhya Pradesh",26.2183,78.1828],
  "ujjain": ["Ujjain","Madhya Pradesh",23.1765,75.7885],
  "sagar": ["Sagar","Madhya Pradesh",23.8388,78.7378],
  "dewas": ["Dewas","Madhya Pradesh",22.9676,76.0534],
  "satna": ["Satna","Madhya Pradesh",24.6005,80.8322],
  "ratlam": ["Ratlam","Madhya Pradesh",23.3315,75.0367],
  "rewa": ["Rewa","Madhya Pradesh",24.5373,81.3042],
  "katni": ["Katni","Madhya Pradesh",23.8343,80.3957],
  "singrauli": ["Singrauli","Madhya Pradesh",24.1997,82.6645],
  "burhanpur": ["Burhanpur","Madhya Pradesh",21.3109,76.2299],
  "khandwa": ["Khandwa","Madhya Pradesh",21.8314,76.3498],
  "raipur": ["Raipur","Chhattisgarh",21.2514,81.6296],
  "bhilai": ["Bhilai","Chhattisgarh",21.1938,81.3509],
  "bilaspur": ["Bilaspur","Chhattisgarh",22.0797,82.1409],
  "korba": ["Korba","Chhattisgarh",22.3595,82.7501],
  "ludhiana": ["Ludhiana","Punjab",30.901,75.8573],
  "amritsar": ["Amritsar","Punjab",31.634,74.8723],
  "jalandhar": ["Jalandhar","Punjab",31.326,75.5762],
  "patiala": ["Patiala","Punjab",30.3398,76.3869],
  "bathinda": ["Bathinda","Punjab",30.211,74.9455],
  "mohali": ["Mohali","Punjab",30.7046,76.7179],
  "pathankot": ["Pathankot","Punjab",32.2684,75.6529],
  "chandigarh": ["Chandigarh","Chandigarh",30.7333,76.7794],
  "faridabad": ["Faridabad","Haryana",28.4089,77.3178],
  "gurgaon-gurugram": ["Gurgaon (Gurugram)","Haryana",28.4595,77.0266],
  "panipat": ["Panipat","Haryana",29.3909,76.9635],
  "ambala": ["Ambala","Haryana",30.3782,76.7767],
  "yamunanagar": ["Yamunanagar","Haryana",30.129,77.2674],
  "rohtak": ["Rohtak","Haryana",28.8955,76.6066],
  "hisar": ["Hisar","Haryana",29.1492,75.7217],
  "karnal": ["Karnal","Haryana",29.6857,76.9905],
  "sonipat": ["Sonipat","Haryana",28.9931,77.0151],
  "dehradun": ["Dehradun","Uttarakhand",30.3165,78.0322],
  "haridwar": ["Haridwar","Uttarakhand",29.9457,78.1642],
  "roorkee": ["Roorkee","Uttarakhand",29.8543,77.888],
  "haldwani": ["Haldwani","Uttarakhand",29.2183,79.513],
  "rishikesh": ["Rishikesh","Uttarakhand",30.0869,78.2676],
  "nainital": ["Nainital","Uttarakhand",29.3919,79.4542],
  "shimla": ["Shimla","Himachal Pradesh",31.1048,77.1734],
  "dharamshala": ["Dharamshala","Himachal Pradesh",32.219,76.3234],
  "manali": ["Manali","Himachal Pradesh",32.2432,77.1892],
  "solan": ["Solan","Himachal Pradesh",30.9045,77.0967],
  "mandi": ["Mandi","Himachal Pradesh",31.7082,76.932],
  "kullu": ["Kullu","Himachal Pradesh",31.9579,77.1095],
  "srinagar": ["Srinagar","Jammu & Kashmir",34.0837,74.7973],
  "jammu": ["Jammu","Jammu & Kashmir",32.7266,74.857],
  "anantnag": ["Anantnag","Jammu & Kashmir",33.7311,75.1487],
  "leh": ["Leh","Ladakh",34.1526,77.5771],
  "guwahati": ["Guwahati","Assam",26.1445,91.7362],
  "silchar": ["Silchar","Assam",24.8333,92.7789],
  "dibrugarh": ["Dibrugarh","Assam",27.4728,94.912],
  "jorhat": ["Jorhat","Assam",26.7509,94.2037],
  "nagaon": ["Nagaon","Assam",26.3464,92.684],
  "tezpur": ["Tezpur","Assam",26.6528,92.7926],
  "agartala": ["Agartala","Tripura",23.8315,91.2868],
  "imphal": ["Imphal","Manipur",24.817,93.9368],
  "shillong": ["Shillong","Meghalaya",25.5788,91.8933],
  "aizawl": ["Aizawl","Mizoram",23.7271,92.7176],
  "dimapur": ["Dimapur","Nagaland",25.9095,93.7265],
  "kohima": ["Kohima","Nagaland",25.6701,94.1077],
  "gangtok": ["Gangtok","Sikkim",27.3389,88.6065],
  "itanagar": ["Itanagar","Arunachal Pradesh",27.0844,93.6053],
  "panaji": ["Panaji","Goa",15.4909,73.8278],
  "margao": ["Margao","Goa",15.2736,73.9582],
  "vasco-da-gama": ["Vasco da Gama","Goa",15.3982,73.8113],
  "puducherry": ["Puducherry","Puducherry",11.9416,79.8083],
  "karaikal": ["Karaikal","Puducherry",10.9254,79.838],
  "port-blair": ["Port Blair","Andaman & Nicobar",11.6234,92.7265]
};
// </CITY_META>

const CITY_ALIASES = {
  visakhapatnam: 'vizag',
  bengaluru: 'bangalore',
  madras: 'chennai',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  gurgaon: 'gurgaon-gurugram',
  gurugram: 'gurgaon-gurugram',
  allahabad: 'allahabad-prayagraj',
  prayagraj: 'allahabad-prayagraj',
  ooty: 'udhagamandalam-ooty',
  udhagamandalam: 'udhagamandalam-ooty',
  kalpetta: 'wayanad-kalpetta',
  wayanad: 'wayanad-kalpetta',
  trivandrum: 'thiruvananthapuram',
  trichy: 'tiruchirappalli',
  cochin: 'kochi',
  calicut: 'kozhikode',
  benares: 'varanasi',
  kashi: 'varanasi',
  baroda: 'vadodara',
  mangaluru: 'mangalore',
  mysuru: 'mysore',
  belagavi: 'belgaum',
  kalaburagi: 'gulbarga',
  hubballi: 'hubli',
  vijayapura: 'bijapur',
  shivamogga: 'shimoga',
  tumakuru: 'tumkur',
  ballari: 'bellary',
  hosapete: 'hospet'
};

export async function onRequest(context) {
  const url = new URL(context.request.url);

  // 1. Force canonical apex domain if accessed via www.weatherspectrum.in or insecure http
  if (url.hostname === 'www.weatherspectrum.in' || url.protocol === 'http:') {
    url.hostname = 'weatherspectrum.in';
    url.protocol = 'https:';
    return new Response(null, {
      status: 301,
      headers: {
        'Location': url.toString(),
        'Cache-Control': 'public, max-age=86400, s-maxage=86400'
      }
    });
  }

  // 2. Protect staging / preview domains (*.pages.dev) from Google Search indexing
  if (url.hostname.endsWith('.pages.dev') || url.hostname.includes('pages.dev')) {
    const targetUrl = new URL(context.request.url);
    targetUrl.hostname = 'weatherspectrum.in';
    targetUrl.protocol = 'https:';
    targetUrl.port = '';
    return new Response(null, {
      status: 301,
      headers: {
        'Location': targetUrl.toString(),
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  // 3. Block raw internal /functions/, legacy sitemaps, removed /ads.txt, and unmapped .well-known paths
  if (url.pathname.startsWith('/functions/')) {
    return new Response(JSON.stringify({
      error: 'Not Found',
      status: 404,
      message: 'Internal function views are restricted'
    }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const unusedPaths404 = new Set([
    '/wp-sitemap.xml',
    '/sitemap_index.xml',
    '/sitemap-index.xml',
    '/sitemap-cities.xml',
    '/sitemap-radar.xml',
    '/sitemap-aqi.xml',
    '/ads.txt',
  ]);
  if (
    unusedPaths404.has(url.pathname.toLowerCase()) ||
    (url.pathname.startsWith('/.well-known/') && url.pathname !== '/.well-known/ai-catalog.json' && url.pathname !== '/.well-known/security.txt')
  ) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  // 4. Consolidated 301 Redirects for Legacy / Deprecated Paths
  const legacyMap = {
    '/vizag.html': '/weather/vizag/',
    '/world.html': '/',
    '/chennai-weather-radar': '/radar/chennai/',
    '/chennai-weather-radar.html': '/radar/chennai/',
    '/vizag-live-rain-radar': '/radar/vizag/',
    '/vizag-live-rain-radar.html': '/radar/vizag/',
    '/chennai-radar': '/radar/chennai/',
    '/chennai-radar.html': '/radar/chennai/',
    '/radar-chennai': '/radar/chennai/',
    '/radar-chennai.html': '/radar/chennai/',
    '/anakapalle-doppler-weather': '/weather/anakapalle/',
    '/anakapalle-doppler-weather.html': '/weather/anakapalle/',
    '/delhi-cpcb-aqi': '/aqi/delhi/',
    '/delhi-cpcb-aqi.html': '/aqi/delhi/',
    '/cyclone-tracker': '/bay-of-bengal-cyclone-tracker/',
    '/cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/bay-of-bengal-cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/radar-scanner': '/radar/',
    '/radar-scanner.html': '/radar/',
    '/marine-wave-forecast': '/',
    '/about.html': '/about/',
    '/contact.html': '/contact/',
    '/privacy.html': '/privacy/',
    '/privacy-policy': '/privacy/',
    '/privacy-policy/': '/privacy/',
    '/terms.html': '/terms/',
    '/terms-of-service': '/terms/',
    '/terms-of-service/': '/terms/',
    '/radar-guide': '/insights/',
    '/insights/how-to-read-doppler-radar': '/insights/',
    '/methodology': '/methodology/',
    '/data-sources': '/data-sources/',
    '/forecast-accuracy': '/methodology/',
    '/editorial-policy': '/editorial-policy/',
    '/cyclone-resource-center': '/bay-of-bengal-cyclone-tracker/',
    '/monsoon-resource-center': '/insights/monsoon-rainfall-forecasting/'
  };

  const cleanPathNoSlash = url.pathname.replace(/\/+$/, '') || '/';
  if (legacyMap[url.pathname]) {
    const destination = legacyMap[url.pathname];
    if (destination !== url.pathname) {
      return Response.redirect(`https://weatherspectrum.in${destination}`, 301);
    }
  } else if (legacyMap[cleanPathNoSlash]) {
    const destination = legacyMap[cleanPathNoSlash];
    if (destination !== url.pathname) {
      return Response.redirect(`https://weatherspectrum.in${destination}`, 301);
    }
  }

  // Legacy flat city pattern redirects: e.g. /city-weather-today/, /city-doppler-radar/, /city-cpcb-aqi/, /city-weather-radar/
  const weatherTodayMatch = url.pathname.match(/^\/([a-z0-9-]+)-weather-today(?:\.html)?\/?$/i);
  if (weatherTodayMatch) {
    const rawSlug = weatherTodayMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/`, 301);
  }
  const dopplerRadarMatch = url.pathname.match(/^\/([a-z0-9-]+?)-(?:doppler-radar|weather-radar|radar)(?:\.html)?\/?$/i);
  if (dopplerRadarMatch) {
    const rawSlug = dopplerRadarMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=radar`, 301);
  }
  const reverseRadarMatch = url.pathname.match(/^\/radar-([a-z0-9-]+)(?:\.html)?\/?$/i);
  if (reverseRadarMatch) {
    const raw = reverseRadarMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (raw !== 'status' && raw !== 'scanner') {
      const slug = CITY_ALIASES[raw] || raw;
      if (VALID_CITY_SLUGS.has(slug)) {
        return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=radar`, 301);
      }
    }
  }
  const cpcbAqiMatch = url.pathname.match(/^\/([a-z0-9-]+)-cpcb-aqi(?:\.html)?\/?$/i);
  if (cpcbAqiMatch) {
    const rawSlug = cpcbAqiMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=aqi`, 301);
  }

  // Sanitize, normalize aliases, and validate city slugs across /weather/, /radar/, /aqi/
  const cityPathMatch = url.pathname.match(/^\/(weather|radar|aqi)\/([a-z0-9-]+?)(?:\/([a-z0-9-]+))?\/?$/i);
  if (cityPathMatch) {
    const section = cityPathMatch[1].toLowerCase();
    const rawCity = cityPathMatch[2];
    const subRoute = (cityPathMatch[3] || '').toLowerCase();
    const normalized = rawCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const canonicalSlug = CITY_ALIASES[normalized] || normalized;

    if (!VALID_CITY_SLUGS.has(canonicalSlug)) {
      return new Response(
        `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Station Not Found | Weather Spectrum</title><meta name="robots" content="noindex, nofollow"></head><body style="font-family:Inter,system-ui,sans-serif;max-width:680px;margin:64px auto;padding:0 16px;background:#020712;color:#f8fafc"><h1>404 — Weather Station Data Unavailable</h1><p style="color:#cbd5e1">No cached meteorological telemetry exists for <code>${normalized}</code>.</p><p><a href="/weather/" style="color:#34d399">Browse All 350+ Indian Cities</a> · <a href="/" style="color:#38bdf8">Return Home</a></p></body></html>`,
        {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'no-store, max-age=0'
          }
        }
      );
    }

    if (rawCity !== canonicalSlug || (section === 'weather' && subRoute === 'today')) {
      return Response.redirect(`https://weatherspectrum.in/${section}/${canonicalSlug}/`, 301);
    }

    // Hybrid Single-Shell: consolidate /radar/{city}/ and /aqi/{city}/ into unified /weather/{city}/
    if (section === 'radar' || section === 'aqi') {
      return Response.redirect(`https://weatherspectrum.in/weather/${canonicalSlug}/?tab=${section}`, 301);
    }
  }

  // 5. Force trailing slash on clean directory routes that do not contain a file extension
  const path = url.pathname;
  if (!path.endsWith('/') && !path.includes('.') && path !== '' && !path.startsWith('/api/') && path !== '/googlecec4dadabc60ab15') {
    url.pathname = `${path}/`;
    return Response.redirect(url.toString(), 301);
  }

  // 5b. Prevent site-wide soft-404s: allowlist valid static/app routes; 404 unknown paths before SPA fallback
  const VALID_STATIC_ROUTES = new Set([
    '/',
    '/index.html',
    '/radar/',
    '/weather/',
    '/aqi/',
    '/weathermap/',
    '/bay-of-bengal-cyclone-tracker/',
    '/about/',
    '/contact/',
    '/insights/',
    '/insights/polar-vortex-global-weather/',
    '/insights/why-delhi-air-turns-toxic/',
    '/insights/monsoon-rainfall-forecasting/',
    '/insights/sea-breeze-coastal-thunderstorms/',
    '/insights/how-to-read-metar-aviation-weather/',
    '/insights/heat-index-wet-bulb-india-summers/',
    '/insights/understanding-cpcb-naqi-pm25/',
    '/insights/tropical-cyclone-categories-imd-bay-of-bengal/',
    '/methodology/',
    '/data-sources/',
    '/editorial-policy/',
    '/privacy/',
    '/terms/',
    '/verification/',
    '/googlecec4dadabc60ab15.html',
    '/googlecec4dadabc60ab15',
  ]);
  const isApiOrInternal = url.pathname.startsWith('/api/') || url.pathname.startsWith('/cdn-cgi/') || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/tiles/') || url.pathname.startsWith('/.well-known/');
  const isValidCityRoute = (() => {
    const m = url.pathname.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/$/i);
    if (!m) return false;
    const slug = CITY_ALIASES[m[1].toLowerCase()] || m[1].toLowerCase();
    const sub = (m[2] || '').toLowerCase();
    return VALID_CITY_SLUGS.has(slug) && (sub === '' || sub === 'hourly' || sub === '10-day' || sub === 'tenday' || sub === 'monthly');
  })();
  const hasFileExt = /\.[a-z0-9]+$/i.test(url.pathname);
  const isHtmlExt = url.pathname.toLowerCase().endsWith('.html');
  if (!isApiOrInternal && (!hasFileExt || isHtmlExt) && !VALID_STATIC_ROUTES.has(url.pathname) && !isValidCityRoute) {
    return new Response(
      '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Not Found | Weather Spectrum</title><meta name="robots" content="noindex, nofollow"></head><body style="font-family:Inter,system-ui,sans-serif;max-width:680px;margin:64px auto;padding:0 16px;background:#020712;color:#f8fafc"><h1>404 — Page Not Found</h1><p style="color:#cbd5e1">The requested Weather Spectrum page does not exist.</p><p><a href="/weather/" style="color:#34d399">Browse 350+ Indian Cities</a> · <a href="/" style="color:#38bdf8">Return Home</a></p></body></html>',
      {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store, max-age=0',
          'CDN-Cache-Control': 'no-store',
          'Cloudflare-CDN-Cache-Control': 'no-store'
        }
      }
    );
  }

  // 5c. Serve canonical apex HTML GET responses from Cloudflare Edge Cache (low TTFB)
  const edgeCache = typeof caches !== 'undefined' && caches && caches.default ? caches.default : null;
  const isCacheableHtmlReq = Boolean(
    edgeCache &&
    context.request.method === 'GET' &&
    url.hostname === 'weatherspectrum.in' &&
    !isApiOrInternal &&
    (!hasFileExt || url.pathname === '/index.html') &&
    (VALID_STATIC_ROUTES.has(url.pathname) || isValidCityRoute) &&
    url.pathname !== '/googlecec4dadabc60ab15' &&
    url.pathname !== '/googlecec4dadabc60ab15.html'
  );
  const edgeCacheKey = isCacheableHtmlReq
    ? new Request(`https://weatherspectrum.in${url.pathname}?__cv=7`, { method: 'GET' })
    : null;
  if (edgeCacheKey) {
    try {
      const cachedRes = await edgeCache.match(edgeCacheKey);
      if (cachedRes) {
        const hitHeaders = new Headers(cachedRes.headers);
        hitHeaders.set('X-Edge-Cache', 'HIT');
        return new Response(cachedRes.body, {
          status: cachedRes.status,
          statusText: cachedRes.statusText,
          headers: hitHeaders
        });
      }
    } catch {}
  }

  // Pass through to next handler or static asset
  const response = await context.next();

  // Never allow SPA text/html fallback on missing non-HTML file extensions (e.g. .xml, .ico, .json, .png, .txt)
  if (hasFileExt && !url.pathname.toLowerCase().endsWith('.html') && !url.pathname.startsWith('/api/')) {
    const fileCt = (response.headers.get('content-type') || '').toLowerCase();
    if ((response.status !== 200 && response.status !== 304 && response.status !== 206) || fileCt.includes('text/html')) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          'CDN-Cache-Control': 'no-store',
          'Cloudflare-CDN-Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      });
    }
  }

  // Never allow SPA text/html fallback on /assets/* to be cached or served with 200
  if (url.pathname.startsWith('/assets/')) {
    const assetCt = (response.headers.get('content-type') || '').toLowerCase();
    if (response.status !== 200 || assetCt.includes('text/html')) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          'CDN-Cache-Control': 'no-store',
          'Cloudflare-CDN-Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      });
    }
    const assetHeaders = new Headers(response.headers);
    assetHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: assetHeaders
    });
  }

  // 6. Guarantee X-Robots-Tag on all API responses and non-apex hosts
  const newHeaders = new Headers(response.headers);
  let modified = false;

  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/functions/')) {
    newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
    modified = true;
  }

  if (url.hostname.endsWith('.pages.dev') || !url.hostname.includes('weatherspectrum.in')) {
    newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
    modified = true;
  }

  // 7. Guarantee immediate Edge & Browser revalidation for HTML documents only (never override /api/* cache headers)
  const contentType = response.headers.get('content-type') || '';
  const isApiPath = url.pathname.startsWith('/api/') || url.pathname.startsWith('/functions/');
  const isHtml =
    !isApiPath &&
    !contentType.includes('application/json') &&
    (contentType.includes('text/html') || url.pathname.endsWith('/') || !url.pathname.includes('.'));
  if (isHtml) {
    newHeaders.set('Vary', 'Accept-Encoding');
    newHeaders.set('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400');
    newHeaders.set('CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    newHeaders.set('Cloudflare-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    modified = true;
  }

  const storeEdgeCache = (res) => {
    if (edgeCacheKey && isHtml && res.status === 200) {
      try {
        const toCache = res.clone();
        const putPromise = edgeCache.put(edgeCacheKey, toCache).catch(() => {});
        if (typeof context.waitUntil === 'function') {
          context.waitUntil(putPromise);
        }
      } catch {}
    }
    return res;
  };

  // 8. Edge HTMLRewriter: Sync head metadata only — NEVER delete or overwrite SSR body content
  if (isHtml && response.status === 200 && typeof HTMLRewriter !== 'undefined') {
    const fitTitle = (base, brand = ' | Weather Spectrum') => {
      const full = `${base}${brand}`;
      if (full.length <= 60) return full;
      const maxBase = 60 - brand.length;
      const trimmed = base.slice(0, maxBase).replace(/\s+\S*$/, '').trimEnd();
      return `${trimmed || base.slice(0, maxBase).trimEnd()}${brand}`;
    };
    const fitDesc = (text, maxLen = 158) => {
      if (text.length <= maxLen) return text;
      const trimmed = text.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[,;:.\s-]+$/, '').trimEnd();
      return `${trimmed || text.slice(0, maxLen - 1).trimEnd()}.`;
    };
    let pageTitle = '';
    let pageDesc = '';
    let canonicalUrl = `https://weatherspectrum.in${url.pathname}`;

    const weatherMatch = url.pathname.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i);
    const radarCityMatch = url.pathname.match(/^\/radar\/([a-z0-9-]+)\/?$/i);
    const aqiCityMatch = url.pathname.match(/^\/aqi\/([a-z0-9-]+)\/?$/i);

    let cityH1 = '';
    let cityIntro = '';
    let cityTime = '';
    let cityFaqHtml = '';
    let cityRegionHtml = '';
    let citySchemaJson = '';
    const escHtml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    if (weatherMatch) {
      const rawSlug = weatherMatch[1].toLowerCase();
      const subRoute = (weatherMatch[2] || '').toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const meta = CITY_META[citySlug];
      const formattedCity = meta
        ? meta[0]
        : citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      const cityState = meta ? meta[1] : 'India';
      const cityLat = meta ? meta[2] : null;
      const cityLon = meta ? meta[3] : null;
      const locLabel = cityState && cityState !== 'India' && cityState.toLowerCase() !== formattedCity.toLowerCase() ? `${formattedCity}, ${cityState}` : `${formattedCity}, India`;
      const coordLabel = cityLat !== null && cityLon !== null ? `${cityLat.toFixed(2)}° N, ${cityLon.toFixed(2)}° E` : '';
      const coordFull = cityLat !== null && cityLon !== null ? `${cityLat}° N, ${cityLon}° E` : 'India';
      canonicalUrl = subRoute
        ? `https://weatherspectrum.in/weather/${citySlug}/${subRoute}/`
        : `https://weatherspectrum.in/weather/${citySlug}/`;
      cityTime = coordLabel
        ? `${locLabel} · ${coordLabel} · Live Numerical Forecast & NAQI`
        : `${locLabel} · Live Numerical Forecast & NAQI`;

      if (subRoute === 'hourly') {
        pageTitle = fitTitle(`${formattedCity} Hourly Weather Forecast`);
        pageDesc = fitDesc(`24h and 48h hourly weather forecast, rain probability, wind, and temperature for ${locLabel} (${coordLabel || 'India'}) on Weather Spectrum.`);
        cityH1 = `${locLabel} Hourly Weather Forecast`;
        cityIntro = `Live hourly forecast for ${locLabel} (${coordFull}) combining NOAA GFS 0.25° numerical grids and MET Norway Locationforecast 2.0 (CC BY 4.0) with temperature, precipitation probability, wind speed, and relative humidity.`;
      } else if (subRoute === '10-day' || subRoute === 'tenday') {
        pageTitle = fitTitle(`${formattedCity} 10-Day Weather Forecast`);
        pageDesc = fitDesc(`10-day high/low temperature, rain probability, and wind outlook for ${locLabel} (${coordLabel || 'India'}) on Weather Spectrum.`);
        cityH1 = `${locLabel} 10-Day Weather Forecast`;
        cityIntro = `Extended 10-day weather outlook for ${locLabel} (${coordFull}) featuring daily highs, lows, precipitation probability, and wind conditions powered by NOAA GFS 0.25° and MET Norway (CC BY 4.0).`;
      } else if (subRoute === 'monthly') {
        pageTitle = fitTitle(`${formattedCity} Monthly Weather Outlook`);
        pageDesc = fitDesc(`Monthly temperature range and rainfall outlook for ${locLabel} (${coordLabel || 'India'}) on Weather Spectrum.`);
        cityH1 = `${locLabel} Monthly Weather Outlook`;
        cityIntro = `Multi-week temperature and rainfall outlook for ${locLabel} (${coordFull}) synthesized from open numerical weather models (NOAA GFS and MET Norway Locationforecast 2.0).`;
      } else {
        pageTitle = fitTitle(`${formattedCity} Weather & 10-Day Forecast`);
        pageDesc = fitDesc(`Live ${locLabel} 10-day forecast, hourly rain & wind, NASA GEOS-CF v2 AQI (NAQI), and airport METAR on Weather Spectrum.`);
        cityH1 = `${locLabel} Weather & 10-Day Forecast`;
        cityIntro = `Live numerical forecast for ${locLabel} (${coordFull}) delivering 10-day daily highs and lows, hourly rain and wind outlook (NOAA GFS 0.25° & MET Norway CC BY 4.0), NASA GEOS-CF v2 air quality on India's CPCB NAQI scale, and nearest active airport METAR observation.`;
      }

      const safeCity = escHtml(formattedCity);
      const safeLoc = escHtml(locLabel);
      const safeCoord = escHtml(coordFull);
      cityFaqHtml = `<h2 id="faq-heading" class="text-base font-bold">${safeCity} Weather &amp; Air Quality FAQ</h2>`
        + `<div class="space-y-1"><h3 class="text-sm font-semibold text-slate-200">What forecast models power ${safeCity} weather on Weather Spectrum?</h3>`
        + `<p class="text-sm text-slate-300 leading-relaxed">Forecasts for ${safeLoc} (${safeCoord}) blend public-domain NOAA NCEP GFS 0.25° and GEFS 0.5° numerical grids with MET Norway Locationforecast 2.0 (CC BY 4.0) point forecasts and nearest active Indian airport METAR observations.</p></div>`
        + `<div class="space-y-1"><h3 class="text-sm font-semibold text-slate-200">How is ${safeCity} air quality (AQI) calculated?</h3>`
        + `<p class="text-sm text-slate-300 leading-relaxed">Air quality values for ${safeCity} come from NASA GMAO GEOS-CF v2 0.25° hourly global atmospheric chemistry forecasts scored against India’s official CPCB National Air Quality Index (NAQI) breakpoints. They are modelled gridded estimates rather than direct CAAQMS ground sensor feeds.</p></div>`
        + `<div class="space-y-1"><h3 class="text-sm font-semibold text-slate-200">How often is ${safeCity} forecast data updated?</h3>`
        + `<p class="text-sm text-slate-300 leading-relaxed">NOAA GFS runs refresh every 6 hours, MET Norway point forecasts and NASA GEOS-CF v2 chemistry grids update hourly at the edge, and optional EUMETSAT Meteosat-9 IR satellite overlays stream live.</p></div>`;

      const getClimateZone = (st, lat, lon) => {
        if (/Jammu|Ladakh|Himachal|Uttarakhand|Sikkim/i.test(st) || (lat > 30.2 && lon > 76)) return 'Himalayan / Sub-Himalayan belt with sharp elevation-driven temperature swings and winter western disturbance spells';
        if (/Arunachal|Assam|Meghalaya|Manipur|Mizoram|Nagaland|Tripura/i.test(st)) return 'Northeast India humid subtropical zone marked by heavy orographic monsoon rainfall and early pre-monsoon thundershowers';
        if (/Rajasthan|Kutch/i.test(st) || (st === 'Gujarat' && lon < 71.5)) return 'Semi-arid / arid western zone with large diurnal temperature ranges, dry summer heat, and brief monsoon convective windows';
        if (/Kerala|Goa|Andaman|Lakshadweep|Puducherry/i.test(st) || (lat < 20 && (lon < 74.2 || lon > 79.8))) return 'Tropical coastal maritime belt strongly shaped by sea-breeze convergence, humid nights, and monsoon moisture plumes';
        if (/Delhi|Punjab|Haryana|Uttar Pradesh|Bihar/i.test(st)) return 'Indo-Gangetic plains featuring pronounced winter radiation inversions, hot pre-monsoon peaks, and seasonal monsoon trough rainfall';
        return 'Peninsular / interior plateau zone influenced by seasonal monsoon shifts, daytime convective heating, and synoptic low-pressure tracks';
      };
      const nearestLinks = cityLat !== null && cityLon !== null
        ? Object.entries(CITY_META)
            .filter(([k]) => k !== citySlug)
            .map(([k, v]) => ({ slug: k, name: v[0], d: (v[2] - cityLat) ** 2 + (v[3] - cityLon) ** 2 }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 6)
            .map(c => `<a href="/weather/${c.slug}/" class="underline hover:text-white">${escHtml(c.name)} Weather</a>`)
            .join(' · ')
        : '';
      const zoneDesc = getClimateZone(cityState, cityLat ?? 20, cityLon ?? 78);
      cityRegionHtml = `<h2 id="data-sources-heading" class="text-base font-bold">${safeCity} Regional Climate Context &amp; Nearby Stations</h2>`
        + `<p class="text-sm text-slate-300 max-w-3xl leading-relaxed">${safeLoc} (${safeCoord}) lies within India&rsquo;s ${escHtml(zoneDesc)}. Grid cells are extracted from public-domain NOAA NCEP GFS 0.25° and GEFS 0.5° numerical runs (6-hourly), MET Norway Locationforecast 2.0 (CC BY 4.0, hourly), and NASA GMAO GEOS-CF v2 atmospheric chemistry forecasts scored on CPCB NAQI breakpoints.</p>`
        + (nearestLinks ? `<p class="text-xs text-slate-300">Nearby Indian city forecasts: ${nearestLinks}</p>` : '')
        + `<p class="text-xs text-slate-400">Read our guides on <a href="/insights/sea-breeze-coastal-thunderstorms/" class="underline hover:text-white">sea-breeze rain</a>, <a href="/insights/understanding-cpcb-naqi-pm25/" class="underline hover:text-white">CPCB NAQI breakpoints</a>, and <a href="/insights/how-to-read-metar-aviation-weather/" class="underline hover:text-white">reading Indian METARs</a>.</p>`;

      const placeNode = {
        '@type': 'Place',
        name: `${locLabel}, India`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: formattedCity,
          addressRegion: cityState,
          addressCountry: 'IN'
        }
      };
      if (cityLat !== null && cityLon !== null) {
        placeNode.geo = {
          '@type': 'GeoCoordinates',
          latitude: cityLat,
          longitude: cityLon
        };
      }

      citySchemaJson = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: pageTitle,
            description: pageDesc,
            inLanguage: 'en-IN',
            isPartOf: { '@id': 'https://weatherspectrum.in/#website' },
            about: placeNode
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${canonicalUrl}#breadcrumb`,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://weatherspectrum.in/' },
              { '@type': 'ListItem', position: 2, name: 'India Weather', item: 'https://weatherspectrum.in/weather/' },
              { '@type': 'ListItem', position: 3, name: `${formattedCity} Weather`, item: canonicalUrl }
            ]
          }
        ]
      });
    } else if (radarCityMatch) {
      const rawSlug = radarCityMatch[1].toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`Live ${formattedCity} Rain & Wind Map`);
      pageDesc = `Inspect live NOAA GFS 0.25° rain and wind forecast layers across ${formattedCity}, India on Weather Spectrum.`;
      canonicalUrl = `https://weatherspectrum.in/radar/${citySlug}/`;
    } else if (aqiCityMatch) {
      const rawSlug = aqiCityMatch[1].toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`${formattedCity} AQI Today & Live PM2.5`);
      pageDesc = `Modelled NASA GEOS-CF v2 air quality index (CPCB NAQI scale) and PM2.5/PM10 outlook for ${formattedCity}, India.`;
      canonicalUrl = `https://weatherspectrum.in/aqi/${citySlug}/`;
    }

    if (pageTitle) {
      const rewriter = new HTMLRewriter()
        .on('title', {
          element(el) {
            el.setInnerContent(pageTitle);
          }
        })
        .on('meta[name="description"]', {
          element(el) {
            el.setAttribute('content', pageDesc);
          }
        })
        .on('link[rel="canonical"]', {
          element(el) {
            el.setAttribute('href', canonicalUrl);
          }
        })
        .on('link[rel="alternate"][hreflang]', {
          element(el) {
            el.setAttribute('href', canonicalUrl);
          }
        })
        .on('meta[property="og:title"]', {
          element(el) {
            el.setAttribute('content', pageTitle);
          }
        })
        .on('meta[property="og:description"]', {
          element(el) {
            el.setAttribute('content', pageDesc);
          }
        })
        .on('meta[property="og:url"]', {
          element(el) {
            el.setAttribute('content', canonicalUrl);
          }
        })
        .on('meta[name="twitter:title"]', {
          element(el) {
            el.setAttribute('content', pageTitle);
          }
        })
        .on('meta[name="twitter:description"]', {
          element(el) {
            el.setAttribute('content', pageDesc);
          }
        })
        .on('meta[name="twitter:url"]', {
          element(el) {
            el.setAttribute('content', canonicalUrl);
          }
        });

      if (cityH1) {
        rewriter
          .on('#static-home h1', {
            element(el) {
              el.setInnerContent(cityH1);
            }
          })
          .on('#static-home main > section:first-of-type > p', {
            element(el) {
              el.setInnerContent(cityIntro);
            }
          })
          .on('#static-home time', {
            element(el) {
              el.setInnerContent(cityTime);
            }
          })
          .on('#static-home section[aria-labelledby="data-sources-heading"]', {
            element(el) {
              el.setInnerContent(cityRegionHtml, { html: true });
            }
          })
          .on('#static-home section[aria-labelledby="faq-heading"]', {
            element(el) {
              el.setInnerContent(cityFaqHtml, { html: true });
            }
          })
          .on('head', {
            element(el) {
              el.append(`<script type="application/ld+json" id="city-route-schema">${citySchemaJson}</script>`, { html: true });
            }
          });
      }

      if (edgeCacheKey) newHeaders.set('X-Edge-Cache', 'MISS');
      const transformed = rewriter.transform(new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      }));
      return storeEdgeCache(transformed);
    }
  }

  if (modified) {
    if (edgeCacheKey && isHtml && response.status === 200) newHeaders.set('X-Edge-Cache', 'MISS');
    const out = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
    return storeEdgeCache(out);
  }

  return response;
}
