const dns = require('node:dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();

const mongoose = require('mongoose');
const crypto = require('crypto');
const Crop = require('./modules/crop/crop.model');
const Batch = require('./modules/batch/batch.model');
const User = require('./modules/user/user.model');
const Order = require('./modules/order/order.model');
const Payment = require('./modules/payment/payment.model');
const passwordHash = (password) => { const salt=crypto.randomBytes(16).toString('hex'); return `${salt}:${crypto.scryptSync(password,salt,64).toString('hex')}`; };
(async () => {
 await mongoose.connect(process.env.MONGODB_URI);
 const cropData=[['Himsagar Mango','Fruit','May to July'],['Langra Mango','Fruit','June to July'],['Lychee','Fruit','May to June'],['Chinigura Rice','Rice & Grain','November to January'],['Potato','Vegetable','December to March'],['Tomato','Vegetable','November to March'],['Sundarbans Honey','Honey & Dairy','April to June'],['Turmeric','Spice','January to March']];
 const crops=[]; for(const [name,category,season] of cropData){let c=await Crop.findOneAndUpdate({name},{$setOnInsert:{name,category,season,isActive:true,description:`Fresh ${name} sourced from local growers.`}},{upsert:true,new:true});crops.push(c)}
 const accounts=[
  {name:'KrishiHaat Admin',email:'admin@krishihaat.demo',role:'admin',password:'Admin@123',isVerified:true},
  {name:'Rajshahi Growers',email:'operator1@krishihaat.demo',role:'operator',password:'Operator@123',farmName:'Rajshahi Growers Cooperative',district:'Rajshahi',isVerified:true},
  {name:'Bogura Fresh Farm',email:'operator2@krishihaat.demo',role:'operator',password:'Operator@123',farmName:'Bogura Fresh Farm',district:'Bogura',isVerified:true},
  {name:'Motin Farmer Group',email:'motin@krishihaat.demo',role:'operator',password:'Operator@123',farmName:'Motin Farmer Group',district:'Dhaka',isVerified:false},
  {name:'Demo Buyer',email:'buyer@krishihaat.demo',role:'user',password:'Buyer@123',district:'Dhaka',isVerified:true}
 ];
 const users={}; for(const a of accounts){let u=await User.findOne({email:a.email});if(!u)u=await User.create({...a,passwordHash:passwordHash(a.password)});else {u.name=a.name;u.role=a.role;u.isVerified=a.isVerified;u.farmName=a.farmName;u.district=a.district;u.passwordHash= passwordHash(a.password);await u.save()}users[a.email]=u;}
 const operators=[accounts[1],accounts[2]]; const names=['Rajshahi Himsagar Mango','Premium Langra Mango','Fresh Lychee Harvest','Chinigura Aromatic Rice','Bogura Potato','Organic Tomato','Sundarbans Honey','Fresh Turmeric','Seasonal Mango Family Pack','Local Farm Produce'];
 const batchIds=[];
 for(let i=0;i<10;i++){
  const operator=operators[i%2], crop=crops[i%crops.length];
  const status=i===6?'dispatched':i===7?'delivered':'open';
  const totalKg= i===2?500:1000, availableKg=i===1?0:i===6?250:i===7?0:totalKg;
  let b=await Batch.findOne({title:names[i],operatorEmail:operator.email});
  if(!b)b=await Batch.create({cropId:crop._id,cropName:crop.name,category:crop.category,title:names[i],description:`Carefully grown ${crop.name} from ${operator.farmName}. Pre-order directly from the grower.`,image:crop.image||'',district:operator.district,harvestDate:new Date(Date.now()+(25+i*4)*86400000),totalKg,availableKg:i===0?totalKg-5:availableKg,pricePerKg:80+i*12,minOrderKg:5,deliveryCharge:80,status,operatorName:operator.name,operatorEmail:operator.email,farmName:operator.farmName});
  batchIds.push(b);
 }
 // One paid demonstration order and matching validated payment.
 const demoBatch=batchIds[0], tranId='KH-DEMO-PAID-ORDER';
 let order=await Order.findOne({tranId});
 if(!order)order=await Order.create({batchId:demoBatch._id,batchTitle:demoBatch.title,cropName:demoBatch.cropName,image:demoBatch.image,harvestDate:demoBatch.harvestDate,operatorEmail:demoBatch.operatorEmail,farmName:demoBatch.farmName,buyerName:users['buyer@krishihaat.demo'].name,buyerEmail:'buyer@krishihaat.demo',buyerPhone:'01700000000',deliveryAddress:'Demo delivery address',deliveryDistrict:'Dhaka',quantityKg:5,pricePerKg:demoBatch.pricePerKg,deliveryCharge:demoBatch.deliveryCharge,totalAmount:5*demoBatch.pricePerKg+demoBatch.deliveryCharge,status:'confirmed',paymentStatus:'paid',tranId});
 if(!await Payment.exists({tranId,status:'VALID'}))await Payment.create({orderId:order._id,batchId:demoBatch._id,tranId,valId:'DEMO-VALID',amount:order.totalAmount,status:'VALID',cardType:'Sandbox Demo',buyerEmail:order.buyerEmail,operatorEmail:order.operatorEmail,cropName:order.cropName});
 console.log('Seed complete: 8 crops, 2 verified operators, 1 unverified operator, 10 batches, admin/operator/buyer demo accounts and a paid demo order.');
 console.log('Demo accounts: admin@krishihaat.demo | operator1@krishihaat.demo | motin@krishihaat.demo | buyer@krishihaat.demo (passwords are listed on the login page only by selection).');
 await mongoose.disconnect();
})().catch(e=>{console.error(e);process.exit(1)});
