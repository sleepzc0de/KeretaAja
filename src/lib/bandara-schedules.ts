export type BandaraStationCode =
  | "BOO"
  | "DPB"
  | "MRI"
  | "SUDB"
  | "DU"
  | "RW"
  | "BPR"
  | "BST";

export type BandaraDirection = "KE_BANDARA" | "DARI_BANDARA";

export interface BandaraStationMeta {
  code: BandaraStationCode;
  name: string;
  alias?: string;
}

export interface BandaraStop {
  stationCode: BandaraStationCode;
  arrivalTime?: string;
  departureTime: string;
  isSwitchback?: boolean;
}

export interface BandaraTrip {
  id: string;
  trainNumber: string;
  firstTrainNumber: string;
  secondTrainNumber: string;
  relation: string;
  direction: BandaraDirection;
  loopCode: "L1" | "L2" | "L3" | "L4" | "L5";
  notes: string | null;
  trainSeries: string;
  carCount: number;
  stops: BandaraStop[];
}

export const BANDARA_STATIONS: readonly BandaraStationMeta[] = [
  { code: "BST", name: "Bandara Soekarno-Hatta", alias: "Soetta / SHIA" },
  { code: "BPR", name: "Batuceper", alias: "Tangerang" },
  { code: "RW", name: "Rawa Buaya" },
  { code: "DU", name: "Duri", alias: "Balik Arah" },
  { code: "SUDB", name: "Sudirman Baru", alias: "BNI City" },
  { code: "MRI", name: "Manggarai" },
  { code: "DPB", name: "Depok Baru" },
  { code: "BOO", name: "Bogor" },
];

export const BANDARA_STATION_MAP: Record<BandaraStationCode, BandaraStationMeta> =
  BANDARA_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<BandaraStationCode, BandaraStationMeta>
  );

export const BANDARA_QUICK_STATIONS: readonly BandaraStationCode[] = [
  "MRI",
  "SUDB",
  "DU",
  "BPR",
  "BST",
  "BOO",
];

export const LOOP_COLORS: Record<BandaraTrip["loopCode"], string> = {
  L1: "#0284c7",
  L2: "#059669",
  L3: "#7c3aed",
  L4: "#d97706",
  L5: "#db2777",
};

interface RawKeBandara {
  ka1: string;
  ka2: string;
  loop: BandaraTrip["loopCode"];
  notes?: string;
  boo?: string;
  dpb?: string;
  mri: string;
  sudb: string;
  duArr: string;
  duDep: string;
  rw: string;
  bpr: string;
  bst: string;
}

interface RawDariBandara {
  ka1: string;
  ka2: string;
  loop: BandaraTrip["loopCode"];
  notes?: string;
  bst: string;
  bpr: string;
  rw: string;
  duArr: string;
  duDep: string;
  sudb: string;
  mri: string;
  dpb?: string;
  boo?: string;
}

const RAW_KE_BANDARA: readonly RawKeBandara[] = [
  { ka1: "801", ka2: "802", loop: "L1", mri: "05:00", sudb: "05:07", duArr: "05:15", duDep: "05:18", rw: "05:28", bpr: "05:35", bst: "05:46" },
  { ka1: "805F", ka2: "806F", loop: "L2", notes: "Batal Sab/Min/Libur", mri: "05:30", sudb: "05:37", duArr: "05:45", duDep: "05:48", rw: "05:58", bpr: "06:05", bst: "06:16" },
  { ka1: "809", ka2: "810", loop: "L3", boo: "04:52", dpb: "05:22", mri: "06:00", sudb: "06:07", duArr: "06:15", duDep: "06:18", rw: "06:28", bpr: "06:35", bst: "06:46" },
  { ka1: "813", ka2: "814", loop: "L4", mri: "06:30", sudb: "06:37", duArr: "06:45", duDep: "06:48", rw: "06:58", bpr: "07:05", bst: "07:16" },
  { ka1: "817", ka2: "818", loop: "L1", mri: "07:00", sudb: "07:07", duArr: "07:15", duDep: "07:18", rw: "07:28", bpr: "07:35", bst: "07:46" },
  { ka1: "821", ka2: "822", loop: "L2", mri: "07:30", sudb: "07:37", duArr: "07:45", duDep: "07:48", rw: "07:58", bpr: "08:05", bst: "08:16" },
  { ka1: "825", ka2: "826", loop: "L5", mri: "08:00", sudb: "08:07", duArr: "08:15", duDep: "08:18", rw: "08:28", bpr: "08:35", bst: "08:46" },
  { ka1: "829", ka2: "830", loop: "L4", mri: "08:30", sudb: "08:37", duArr: "08:45", duDep: "08:48", rw: "08:58", bpr: "09:05", bst: "09:16" },
  { ka1: "833", ka2: "834", loop: "L1", mri: "09:00", sudb: "09:07", duArr: "09:15", duDep: "09:18", rw: "09:28", bpr: "09:35", bst: "09:46" },
  { ka1: "837", ka2: "838", loop: "L2", mri: "09:30", sudb: "09:37", duArr: "09:45", duDep: "09:48", rw: "09:58", bpr: "10:05", bst: "10:16" },
  { ka1: "841", ka2: "842", loop: "L3", boo: "09:00", dpb: "09:29", mri: "10:00", sudb: "10:07", duArr: "10:15", duDep: "10:18", rw: "10:28", bpr: "10:35", bst: "10:46" },
  { ka1: "845", ka2: "846", loop: "L4", mri: "10:30", sudb: "10:37", duArr: "10:45", duDep: "10:48", rw: "10:58", bpr: "11:05", bst: "11:16" },
  { ka1: "849", ka2: "850", loop: "L1", mri: "11:00", sudb: "11:07", duArr: "11:15", duDep: "11:18", rw: "11:28", bpr: "11:35", bst: "11:46" },
  { ka1: "853", ka2: "854", loop: "L2", mri: "11:30", sudb: "11:37", duArr: "11:45", duDep: "11:48", rw: "11:58", bpr: "12:05", bst: "12:16" },
  { ka1: "857", ka2: "858", loop: "L3", mri: "12:00", sudb: "12:07", duArr: "12:15", duDep: "12:18", rw: "12:28", bpr: "12:35", bst: "12:46" },
  { ka1: "861", ka2: "862", loop: "L4", mri: "12:30", sudb: "12:37", duArr: "12:45", duDep: "12:48", rw: "12:58", bpr: "13:05", bst: "13:16" },
  { ka1: "865", ka2: "866", loop: "L1", mri: "13:00", sudb: "13:07", duArr: "13:15", duDep: "13:18", rw: "13:28", bpr: "13:35", bst: "13:46" },
  { ka1: "869", ka2: "870", loop: "L2", mri: "13:30", sudb: "13:37", duArr: "13:45", duDep: "13:48", rw: "13:58", bpr: "14:05", bst: "14:16" },
  { ka1: "873", ka2: "874", loop: "L3", mri: "14:00", sudb: "14:07", duArr: "14:15", duDep: "14:18", rw: "14:28", bpr: "14:35", bst: "14:46" },
  { ka1: "877", ka2: "878", loop: "L4", mri: "14:30", sudb: "14:37", duArr: "14:45", duDep: "14:48", rw: "14:58", bpr: "15:05", bst: "15:16" },
  { ka1: "881", ka2: "882", loop: "L1", mri: "15:00", sudb: "15:07", duArr: "15:15", duDep: "15:18", rw: "15:28", bpr: "15:35", bst: "15:46" },
  { ka1: "885", ka2: "886", loop: "L2", mri: "15:30", sudb: "15:37", duArr: "15:45", duDep: "15:48", rw: "15:58", bpr: "16:05", bst: "16:16" },
  { ka1: "889", ka2: "890", loop: "L3", mri: "16:00", sudb: "16:07", duArr: "16:15", duDep: "16:18", rw: "16:28", bpr: "16:35", bst: "16:46" },
  { ka1: "893", ka2: "894", loop: "L4", mri: "16:30", sudb: "16:37", duArr: "16:45", duDep: "16:48", rw: "16:58", bpr: "17:05", bst: "17:16" },
  { ka1: "897", ka2: "898", loop: "L1", mri: "17:00", sudb: "17:07", duArr: "17:15", duDep: "17:18", rw: "17:28", bpr: "17:35", bst: "17:46" },
  { ka1: "901", ka2: "902", loop: "L2", mri: "17:30", sudb: "17:37", duArr: "17:45", duDep: "17:48", rw: "17:58", bpr: "18:05", bst: "18:16" },
  { ka1: "905", ka2: "906", loop: "L3", mri: "18:00", sudb: "18:07", duArr: "18:15", duDep: "18:18", rw: "18:28", bpr: "18:35", bst: "18:46" },
  { ka1: "909", ka2: "910", loop: "L4", mri: "18:30", sudb: "18:37", duArr: "18:45", duDep: "18:48", rw: "18:58", bpr: "19:05", bst: "19:16" },
  { ka1: "913", ka2: "914", loop: "L5", mri: "19:00", sudb: "19:07", duArr: "19:15", duDep: "19:18", rw: "19:28", bpr: "19:35", bst: "19:46" },
  { ka1: "917", ka2: "918", loop: "L2", mri: "19:30", sudb: "19:37", duArr: "19:45", duDep: "19:48", rw: "19:58", bpr: "20:05", bst: "20:16" },
  { ka1: "921", ka2: "922", loop: "L3", mri: "20:00", sudb: "20:07", duArr: "20:15", duDep: "20:18", rw: "20:28", bpr: "20:35", bst: "20:46" },
  { ka1: "925F", ka2: "926F", loop: "L4", notes: "Batal Sab/Min/Libur", mri: "20:30", sudb: "20:37", duArr: "20:45", duDep: "20:48", rw: "20:58", bpr: "21:05", bst: "21:16" },
  { ka1: "929", ka2: "930", loop: "L1", boo: "20:00", dpb: "20:30", mri: "21:00", sudb: "21:07", duArr: "21:15", duDep: "21:18", rw: "21:28", bpr: "21:35", bst: "21:46" },
  { ka1: "933F", ka2: "934F", loop: "L2", notes: "Batal Sab/Min/Libur", mri: "21:30", sudb: "21:37", duArr: "21:45", duDep: "21:48", rw: "21:58", bpr: "22:05", bst: "22:16" },
  { ka1: "937", ka2: "938", loop: "L3", mri: "22:00", sudb: "22:07", duArr: "22:15", duDep: "22:18", rw: "22:28", bpr: "22:35", bst: "22:46" },
];

const RAW_DARI_BANDARA: readonly RawDariBandara[] = [
  { ka1: "803", ka2: "804", loop: "L1", bst: "05:57", bpr: "06:09", rw: "06:16", duArr: "06:25", duDep: "06:28", sudb: "06:37", mri: "06:43" },
  { ka1: "807F", ka2: "808F", loop: "L2", notes: "Batal Sab/Min/Libur", bst: "06:27", bpr: "06:39", rw: "06:46", duArr: "06:55", duDep: "06:58", sudb: "07:07", mri: "07:13" },
  { ka1: "811", ka2: "812", loop: "L3", bst: "06:57", bpr: "07:09", rw: "07:16", duArr: "07:25", duDep: "07:28", sudb: "07:37", mri: "07:44", dpb: "08:13", boo: "08:42" },
  { ka1: "815", ka2: "816", loop: "L4", bst: "07:27", bpr: "07:39", rw: "07:46", duArr: "07:55", duDep: "07:58", sudb: "08:07", mri: "08:13" },
  { ka1: "819", ka2: "820", loop: "L1", bst: "07:57", bpr: "08:09", rw: "08:16", duArr: "08:25", duDep: "08:28", sudb: "08:37", mri: "08:43" },
  { ka1: "823", ka2: "824", loop: "L2", bst: "08:27", bpr: "08:39", rw: "08:46", duArr: "08:55", duDep: "08:58", sudb: "09:07", mri: "09:13" },
  { ka1: "827", ka2: "828", loop: "L5", bst: "08:57", bpr: "09:09", rw: "09:16", duArr: "09:25", duDep: "09:28", sudb: "09:37", mri: "09:43" },
  { ka1: "831", ka2: "832", loop: "L4", bst: "09:27", bpr: "09:39", rw: "09:46", duArr: "09:55", duDep: "09:58", sudb: "10:07", mri: "10:13" },
  { ka1: "835", ka2: "836", loop: "L1", bst: "09:57", bpr: "10:09", rw: "10:16", duArr: "10:25", duDep: "10:28", sudb: "10:37", mri: "10:43" },
  { ka1: "839", ka2: "840", loop: "L2", bst: "10:27", bpr: "10:39", rw: "10:46", duArr: "10:55", duDep: "10:58", sudb: "11:07", mri: "11:13" },
  { ka1: "843", ka2: "844", loop: "L3", bst: "10:57", bpr: "11:09", rw: "11:16", duArr: "11:25", duDep: "11:28", sudb: "11:37", mri: "11:43" },
  { ka1: "847", ka2: "848", loop: "L4", bst: "11:27", bpr: "11:39", rw: "11:46", duArr: "11:55", duDep: "11:58", sudb: "12:07", mri: "12:13" },
  { ka1: "851", ka2: "852", loop: "L1", bst: "11:57", bpr: "12:09", rw: "12:16", duArr: "12:25", duDep: "12:28", sudb: "12:37", mri: "12:43" },
  { ka1: "855", ka2: "856", loop: "L2", bst: "12:27", bpr: "12:39", rw: "12:46", duArr: "12:55", duDep: "12:58", sudb: "13:07", mri: "13:13" },
  { ka1: "859", ka2: "860", loop: "L3", bst: "12:57", bpr: "13:09", rw: "13:16", duArr: "13:25", duDep: "13:28", sudb: "13:37", mri: "13:43" },
  { ka1: "863", ka2: "864", loop: "L4", bst: "13:27", bpr: "13:39", rw: "13:46", duArr: "13:55", duDep: "13:58", sudb: "14:07", mri: "14:13" },
  { ka1: "867", ka2: "868", loop: "L1", bst: "13:57", bpr: "14:09", rw: "14:16", duArr: "14:25", duDep: "14:28", sudb: "14:37", mri: "14:43" },
  { ka1: "871", ka2: "872", loop: "L2", bst: "14:27", bpr: "14:39", rw: "14:46", duArr: "14:55", duDep: "14:58", sudb: "15:07", mri: "15:13" },
  { ka1: "875", ka2: "876", loop: "L3", bst: "14:57", bpr: "15:09", rw: "15:16", duArr: "15:25", duDep: "15:28", sudb: "15:37", mri: "15:43" },
  { ka1: "879", ka2: "880", loop: "L4", bst: "15:27", bpr: "15:39", rw: "15:46", duArr: "15:55", duDep: "15:58", sudb: "16:07", mri: "16:13" },
  { ka1: "883", ka2: "884", loop: "L1", bst: "15:57", bpr: "16:09", rw: "16:16", duArr: "16:25", duDep: "16:28", sudb: "16:37", mri: "16:43" },
  { ka1: "887", ka2: "888", loop: "L2", bst: "16:27", bpr: "16:39", rw: "16:46", duArr: "16:55", duDep: "16:58", sudb: "17:07", mri: "17:13" },
  { ka1: "891", ka2: "892", loop: "L3", bst: "16:57", bpr: "17:09", rw: "17:16", duArr: "17:25", duDep: "17:28", sudb: "17:37", mri: "17:43" },
  { ka1: "895", ka2: "896", loop: "L4", bst: "17:27", bpr: "17:39", rw: "17:46", duArr: "17:55", duDep: "17:58", sudb: "18:07", mri: "18:13" },
  { ka1: "899", ka2: "900", loop: "L1", bst: "17:57", bpr: "18:09", rw: "18:16", duArr: "18:25", duDep: "18:28", sudb: "18:38", mri: "18:44", dpb: "19:16", boo: "19:46" },
  { ka1: "903", ka2: "904", loop: "L2", bst: "18:27", bpr: "18:39", rw: "18:46", duArr: "18:55", duDep: "18:58", sudb: "19:07", mri: "19:13" },
  { ka1: "907", ka2: "908", loop: "L3", bst: "18:57", bpr: "19:09", rw: "19:16", duArr: "19:25", duDep: "19:28", sudb: "19:37", mri: "19:43" },
  { ka1: "911", ka2: "912", loop: "L4", bst: "19:27", bpr: "19:39", rw: "19:46", duArr: "19:55", duDep: "19:58", sudb: "20:07", mri: "20:13" },
  { ka1: "915", ka2: "916", loop: "L5", bst: "19:57", bpr: "20:09", rw: "20:16", duArr: "20:25", duDep: "20:28", sudb: "20:38", mri: "20:44", dpb: "21:16", boo: "21:45" },
  { ka1: "919", ka2: "920", loop: "L2", bst: "20:27", bpr: "20:39", rw: "20:46", duArr: "20:55", duDep: "20:58", sudb: "21:07", mri: "21:13" },
  { ka1: "923", ka2: "924", loop: "L3", bst: "20:57", bpr: "21:09", rw: "21:16", duArr: "21:25", duDep: "21:28", sudb: "21:37", mri: "21:43" },
  { ka1: "927F", ka2: "928F", loop: "L4", notes: "Batal Sab/Min/Libur", bst: "21:27", bpr: "21:39", rw: "21:46", duArr: "21:55", duDep: "21:58", sudb: "22:08", mri: "22:13" },
  { ka1: "931", ka2: "932", loop: "L1", bst: "21:57", bpr: "22:09", rw: "22:16", duArr: "22:25", duDep: "22:28", sudb: "22:38", mri: "22:43" },
  { ka1: "935F", ka2: "936F", loop: "L2", notes: "Batal Sab/Min/Libur", bst: "22:27", bpr: "22:39", rw: "22:46", duArr: "22:55", duDep: "22:58", sudb: "23:08", mri: "23:13" },
  { ka1: "939", ka2: "940", loop: "L3", bst: "22:57", bpr: "23:09", rw: "23:16", duArr: "23:25", duDep: "23:28", sudb: "23:38", mri: "23:43" },
];

export const BANDARA_TRIPS: readonly BandaraTrip[] = [
  ...RAW_KE_BANDARA.map((row): BandaraTrip => {
    const stops: BandaraStop[] = [];
    if (row.boo) stops.push({ stationCode: "BOO", departureTime: row.boo });
    if (row.dpb) stops.push({ stationCode: "DPB", departureTime: row.dpb });
    stops.push(
      { stationCode: "MRI", departureTime: row.mri },
      { stationCode: "SUDB", departureTime: row.sudb },
      {
        stationCode: "DU",
        arrivalTime: row.duArr,
        departureTime: row.duDep,
        isSwitchback: true,
      },
      { stationCode: "RW", departureTime: row.rw },
      { stationCode: "BPR", departureTime: row.bpr },
      { stationCode: "BST", arrivalTime: row.bst, departureTime: row.bst }
    );

    const originName = row.boo ? "Bogor" : "Manggarai";
    return {
      id: `bandara-${row.ka1}-${row.ka2}`,
      trainNumber: `${row.ka1}/${row.ka2}`,
      firstTrainNumber: row.ka1,
      secondTrainNumber: row.ka2,
      relation: `${originName} - Bandara Soekarno-Hatta`,
      direction: "KE_BANDARA",
      loopCode: row.loop,
      notes: row.notes ?? null,
      trainSeries: "EA203",
      carCount: 6,
      stops,
    };
  }),
  ...RAW_DARI_BANDARA.map((row): BandaraTrip => {
    const stops: BandaraStop[] = [
      { stationCode: "BST", departureTime: row.bst },
      { stationCode: "BPR", departureTime: row.bpr },
      { stationCode: "RW", departureTime: row.rw },
      {
        stationCode: "DU",
        arrivalTime: row.duArr,
        departureTime: row.duDep,
        isSwitchback: true,
      },
      { stationCode: "SUDB", departureTime: row.sudb },
      {
        stationCode: "MRI",
        arrivalTime: row.boo ? undefined : row.mri,
        departureTime: row.mri,
      },
    ];
    if (row.dpb) stops.push({ stationCode: "DPB", departureTime: row.dpb });
    if (row.boo)
      stops.push({
        stationCode: "BOO",
        arrivalTime: row.boo,
        departureTime: row.boo,
      });

    const destName = row.boo ? "Bogor" : "Manggarai";
    return {
      id: `bandara-${row.ka1}-${row.ka2}`,
      trainNumber: `${row.ka1}/${row.ka2}`,
      firstTrainNumber: row.ka1,
      secondTrainNumber: row.ka2,
      relation: `Bandara Soekarno-Hatta - ${destName}`,
      direction: "DARI_BANDARA",
      loopCode: row.loop,
      notes: row.notes ?? null,
      trainSeries: "EA203",
      carCount: 6,
      stops,
    };
  }),
];