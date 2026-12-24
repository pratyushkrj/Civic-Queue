import fs from "node:fs";
import path from "node:path";
import mongoose, { Schema } from "mongoose";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

const DEPARTMENTS = [
  "PWD",
  "Water",
  "Electricity",
  "Sanitation",
  "General",
] as const;

const STATUSES = ["Open", "In Progress", "Resolved"] as const;

const IssueSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    ward: { type: String, required: true, trim: true },
    reporterName: { type: String, default: "Anonymous", trim: true },
    department: { type: String, enum: DEPARTMENTS, default: "General" },
    severity: { type: Number, min: 1, max: 10, default: 5 },
    aiSummary: { type: String, default: "" },
    status: { type: String, enum: STATUSES, default: "Open" },
    upvotes: { type: Number, default: 1 },
  },
  { timestamps: true }
);

const Issue = mongoose.models.Issue ?? mongoose.model("Issue", IssueSchema);

const SEED_ISSUES = [
  {
    title: "Deep crater pothole causing two-wheeler skids on Outer Ring Road",
    description:
      "A two-foot-wide pothole near the Iblur flyover service lane fills with rainwater and has caused multiple minor falls during evening peak hours.",
    location: "Outer Ring Road service lane, near Iblur Junction",
    ward: "Ward 150",
    reporterName: "Rohan Deshmukh",
    department: "PWD",
    severity: 8,
    aiSummary: "Hazardous pothole on Outer Ring Road service lane causing evening two-wheeler skids.",
    status: "Open",
    upvotes: 34,
  },
  {
    title: "Damaged footpath slabs outside metro station entrance",
    description:
      "Several concrete pedestrian slabs have cracked and tilted along a 40-meter stretch, obstructing commuters and wheelchair access.",
    location: "MG Road Metro Exit Gate 2",
    ward: "Ward 111",
    reporterName: "Meera Nair",
    department: "PWD",
    severity: 5,
    aiSummary: "Cracked footpath slabs obstruct pedestrian and wheelchair access at metro exit.",
    status: "In Progress",
    upvotes: 12,
  },
  {
    title: "Major drinking water pipeline leak flooding residential cross road",
    description:
      "An underground distribution line burst early morning, sending clean water down two lanes and dropping pressure across 60 households.",
    location: "12th Cross, Indiranagar 2nd Stage",
    ward: "Ward 80",
    reporterName: "Karthik Iyer",
    department: "Water",
    severity: 9,
    aiSummary: "Major pipeline rupture flooding residential street and reducing pressure to 60 homes.",
    status: "In Progress",
    upvotes: 42,
  },
  {
    title: "Low evening water supply pressure in upper-floor flats",
    description:
      "Residents on second and third floors have received weak trickle flow during the 6 PM supply cycle for the past week.",
    location: "BTM Layout 2nd Stage, 16th Main",
    ward: "Ward 176",
    reporterName: "Ananya Verma",
    department: "Water",
    severity: 4,
    aiSummary: "Recurring low evening water pressure affecting upper-floor residences in BTM Layout.",
    status: "Resolved",
    upvotes: 9,
  },
  {
    title: "Exposed live junction box near primary school gate",
    description:
      "The metal cover of a roadside power distribution box is missing with loose insulated wires accessible at child height.",
    location: "Near Government Primary School, Koramangala 4th Block",
    ward: "Ward 151",
    reporterName: "Sandeep Kulkarni",
    department: "Electricity",
    severity: 9,
    aiSummary: "Open live power junction box poses electrocution risk near primary school gate.",
    status: "Open",
    upvotes: 38,
  },
  {
    title: "Row of six streetlights non-functional along park perimeter",
    description:
      "Six consecutive LED poles have stayed dark since Tuesday's feeder outage, leaving the jogging track perimeter unlit after dusk.",
    location: "Jayanagar 3rd Block East Park Road",
    ward: "Ward 168",
    reporterName: "Anonymous",
    department: "Electricity",
    severity: 6,
    aiSummary: "Six consecutive streetlights out along Jayanagar park perimeter after feeder outage.",
    status: "Open",
    upvotes: 17,
  },
  {
    title: "Overflowing garbage transfer point blocking market lane",
    description:
      "Missed morning collection for two days has caused mixed waste to spill onto the carriageway near vegetable stalls.",
    location: "K.R. Market Annex, Avenue Road",
    ward: "Ward 139",
    reporterName: "Imran Siddiqui",
    department: "Sanitation",
    severity: 7,
    aiSummary: "Uncollected mixed waste overflowing from transfer point onto busy market lane.",
    status: "In Progress",
    upvotes: 23,
  },
  {
    title: "Mild littering and full public dustbin near bus shelter",
    description:
      "The single roadside bin beside the bus stop overflows every afternoon and needs a larger bin or an extra pickup sweep.",
    location: "HSR Layout BDA Complex Bus Stop",
    ward: "Ward 174",
    reporterName: "Priya Menon",
    department: "Sanitation",
    severity: 3,
    aiSummary: "Undersized roadside bin near bus shelter requires extra afternoon collection.",
    status: "Resolved",
    upvotes: 4,
  },
] as const;

async function main() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI in environment or .env.local");
  }

  await mongoose.connect(uri, { bufferCommands: false });

  try {
    let inserted = 0;
    for (const item of SEED_ISSUES) {
      const result = await Issue.updateOne(
        { title: item.title },
        { $setOnInsert: item },
        { upsert: true }
      );
      if (result.upsertedCount > 0) inserted += 1;
    }

    const total = await Issue.countDocuments();
    console.log(
      `Seed complete: ${inserted} inserted, ${SEED_ISSUES.length - inserted} already existed (${total} total issues).`
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
