const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const bcrypt = require("bcrypt");
const path = require("path"); // ✅ ADDED

const app = express();

/* ===============================
   MIDDLEWARE
================================ */

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public"))); // ✅ ADDED
app.use("/background-pics", express.static(path.join(__dirname, "Background pics")));

/* ===============================
   CONNECT TO MONGODB
================================ */

mongoose.connect("mongodb://prasad:prasad_db@ac-w2qtyuc-shard-00-00.ahgqemu.mongodb.net:27017,ac-w2qtyuc-shard-00-01.ahgqemu.mongodb.net:27017,ac-w2qtyuc-shard-00-02.ahgqemu.mongodb.net:27017/?ssl=true&replicaSet=atlas-9smfoe-shard-0&authSource=admin&appName=Projects/eventDB")
.then(()=>console.log("✅ MongoDB Connected"))
.catch(err=>console.log("❌ MongoDB Error:",err));

/* ===============================
   USER SCHEMA
================================ */

const userSchema = new mongoose.Schema({
username:{ type:String, required:true, unique:true, trim:true },
email:{ type:String, required:true, unique:true, trim:true },
password:{ type:String, required:true }
},{timestamps:true});

const User = mongoose.model("User",userSchema);

/* ===============================
   EVENT REGISTRATION SCHEMA
================================ */

const registrationSchema = new mongoose.Schema({
event:String,
name:String,
roll:String,
email:String,
department:String,
year:String
},{timestamps:true});

const Registration = mongoose.model("Registration",registrationSchema);

/* ===============================
   DEFAULT ROUTE (FRONTEND)
================================ */

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* ===============================
   SIGNUP API
================================ */

app.post("/signup",async(req,res)=>{
try{

const {username,email,password} = req.body;

if(!username || !email || !password){
return res.json({ success:false, message:"Please fill all fields" });
}

const existingUser = await User.findOne({ $or:[{email},{username}] });

if(existingUser){
return res.json({ success:false, message:"User already exists" });
}

const hashedPassword = await bcrypt.hash(password,10);

const newUser = new User({ username,email,password:hashedPassword });

await newUser.save();

res.json({ success:true, message:"Signup successful" });

}catch(err){
console.log(err);
res.status(500).json({ success:false, message:"Signup error" });
}
});

/* ===============================
   LOGIN API
================================ */

app.post("/login",async(req,res)=>{
try{

const {email,password} = req.body;

if(!email || !password){
return res.json({ success:false, message:"Please enter email and password" });
}

const user = await User.findOne({email});

if(!user){
return res.json({ success:false, message:"User not found" });
}

const match = await bcrypt.compare(password,user.password);

if(!match){
return res.json({ success:false, message:"Incorrect password" });
}

res.json({ success:true, message:"Login successful", username:user.username });

}catch(err){
console.log(err);
res.status(500).json({ success:false, message:"Login error" });
}
});

/* ===============================
   RESET PASSWORD
================================ */

app.post("/reset-password",async(req,res)=>{
try{

const {email,password} = req.body;

if(!email || !password){
return res.json({ success:false, message:"Please fill all fields" });
}

const user = await User.findOne({email});

if(!user){
return res.json({ success:false, message:"User not found" });
}

const hashedPassword = await bcrypt.hash(password,10);

user.password = hashedPassword;

await user.save();

res.json({ success:true, message:"Password updated successfully" });

}catch(err){
console.log(err);
res.status(500).json({ success:false, message:"Password reset error" });
}
});

/* ===============================
   EVENT REGISTRATION
================================ */

app.post("/register",async(req,res)=>{
try{

const {event,name,roll,email,department,year} = req.body;

const existing = await Registration.findOne({ event,email });

if(existing){
return res.json({ success:false, message:"You already registered for this event" });
}

const newRegistration = new Registration({ event,name,roll,email,department,year });

await newRegistration.save();

res.json({ success:true, message:"Registration Successful" });

}catch(err){
console.log(err);
res.status(500).json({ success:false, message:"Server Error" });
}
});

/* ===============================
   GET ALL REGISTRATIONS
================================ */

app.get("/registrations",async(req,res)=>{
try{
const data = await Registration.find();
res.json(data);
}catch(err){
res.status(500).json({ message:"Error fetching registrations" });
}
});

/* ===============================
   DELETE REGISTRATION
================================ */

app.delete("/delete/:id",async(req,res)=>{
try{
await Registration.findByIdAndDelete(req.params.id);
res.json({ message:"Registration deleted successfully" });
}catch(err){
console.log(err);
res.status(500).json({ message:"Delete failed" });
}
});

/* ===============================
   DOWNLOAD EXCEL
================================ */

app.get("/download",async(req,res)=>{
try{

const registrations = await Registration.find();

const workbook = new ExcelJS.Workbook();
const worksheet = workbook.addWorksheet("Registrations");

worksheet.columns = [
{header:"Event",key:"event",width:20},
{header:"Name",key:"name",width:20},
{header:"Roll",key:"roll",width:15},
{header:"Email",key:"email",width:30},
{header:"Department",key:"department",width:15},
{header:"Year",key:"year",width:10}
];

registrations.forEach(reg=>{
worksheet.addRow(reg);
});

res.setHeader("Content-Type","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
res.setHeader("Content-Disposition","attachment; filename=registrations.xlsx");

await workbook.xlsx.write(res);
res.end();

}catch(err){
console.log(err);
res.status(500).send("Excel download error");
}
});

/* ===============================
   START SERVER
================================ */

app.listen(5000,()=>{
console.log("🚀 Server running on http://localhost:5000");
});