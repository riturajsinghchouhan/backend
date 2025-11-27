import express from 'express';
import OrderModel from '../model/order_model.js';

const router = express.Router();

// Place Order
router.post('/place', async (req, res) => {
  try {
    const order = new OrderModel({
      ...req.body,
      deliveryAddress: req.body.location || req.body.address,
    });

    await order.save();
    res.send({ success: true, message: 'Order placed!' });
  } catch (err) {
    res.status(500).send({ success: false, message: 'Failed to place order' });
  }
});


router.post('/cancel',async(req,res)=>{
  try{
    const {orderId}=req.body;
    await OrderModel.updateOne({_id:orderId},{status:'Cancelled'});
    res.json({success:true,message:'Order cancelled'});
  }
  catch (err) {
    res.status(500).send({ success: false, message: 'Failed to place order' });
  }
})

// Fetch All Orders (Admin)
router.get('/all', async (req, res) => { 
  //console.log("h1")
  const orders = await OrderModel.find().sort({ createdAt: -1 });
  res.send(orders);
});

// Fetch Orders by userId
router.get('/orders', async (req, res) => {
  
  const { userId } = req.query;
 
  if (!userId) return res.status(400).send({ success: false, message: 'User ID is required' });

  try {
    const userOrders = await OrderModel.find({ userId }).sort({ createdAt: -1 });
    res.send(userOrders);
  } catch (err) {
    console.log(err)
    res.status(500).send({ success: false, message: 'Failed to fetch orders' });
  }
});

// Update Order Status
router.put('/status/:id', async (req, res) => {
  await OrderModel.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.send({ success: true });
});
// ===============================
// SALES FILTER API (Admin)
// ===============================
router.get('/filter', async (req, res) => {
  try {
    const { type, year, month } = req.query;
    const now = new Date();

    let start, end;

    // Today's Sales
    if (type === "today") {
      start = new Date(now.setHours(0, 0, 0, 0));
      end = new Date();
    }

    // Last 7 Days
    else if (type === "last_week") {
      start = new Date();
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      end = new Date();
    }

    // Last Month
    else if (type === "last_month") {
      const y = now.getFullYear();
      const m = now.getMonth();
      start = new Date(y, m - 1, 1);
      end = new Date(y, m, 0, 23, 59, 59);
    }

    // Specific Month
    else if (type === "monthly") {
      if (!year || !month) {
        return res.status(400).send({ success: false, message: "Year and month required" });
      }

      start = new Date(year, month - 1, 1);
      end = new Date(year, month, 0, 23, 59, 59);
    }

    // All Sales
    else if (type === "all") {
      start = new Date(1970);
      end = new Date();
    }

    else {
      return res.status(400).send({ success: false, message: "Invalid filter type" });
    }

    // Query Orders
    const orders = await OrderModel.find({
      createdAt: { $gte: start, $lte: end }
    }).sort({ createdAt: -1 });

    res.send(orders);

  } catch (err) {
    console.log(err);
    res.status(500).send({ success: false, message: "Something went wrong" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const orders = await OrderModel.find();

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    const pending = orders.filter(o => o.status === "Pending").length;
    const delivered = orders.filter(o => o.status === "Delivered").length;

    // Today sales
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySales = orders
      .filter(o => new Date(o.createdAt) >= today)
      .reduce((sum, o) => sum + o.total, 0);

    res.json({ totalOrders, totalRevenue, pending, delivered, todaySales });
  } catch (error) {
    res.status(500).json({ error });
  }
});


export default router;




