const express = require('express')
const mongoose =require('mongoose')
const app = express()

/*
mongoose.connect("mongodb://127.0.0.1:27017/helpdeskDB")
  .then(() => console.log("Connected to MongoDB"))
  .catch(err => console.log("MongoDB connection error:", err.message));
*/

mongoose.connect("mongodb+srv://lungasityebi:lungasityebi@cluster0.ychbseh.mongodb.net/?appName=Cluster0")
  .then(() => console.log("Connected to MongoDB"))
  .catch(err => console.log("MongoDB connection error:", err.message));

app.use(express.json())
app.use(express.urlencoded({extended: true}))

// =========== QUESTION 1 ===========
// Q 1.2
const ticketSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    required: true,
    unique: true
  },

  studentNumber: {
    type: String,
    required: true,
    match: /^[0-9]{9}$/
  },

  fullName: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },

  issueCategory: {
    type: String,
    required: true,
    enum: ["Network", "Hardware", "Software", "Login"]
  },

  priorityLevel: {
    type: String,
    required: true,
    enum: ["Low", "Medium", "High"]
  },

  description: {
    type: String,
    required: true,
    minlength: 10
  }
});

const mockTickets = [
  {
    ticketId: "T101",
    studentNumber: "221456789",
    fullName: "Lerato Mokoena",
    email: "lerato@uj.ac.za",
    issueCategory: "Network",
    priorityLevel: "High",
    description: "Cannot connect to campus WiFi from residence"
  },
  {
    ticketId: "T102",
    studentNumber: "22145",
    fullName: "Thabo N",
    email: "thabouj.ac.za",
    issueCategory: "Hardware",
    priorityLevel: "Medium",
    description: "Laptop problem"
  },
  {
    ticketId: "T103",
    studentNumber: "221987654",
    fullName: "",
    email: "amina@uj.ac.za",
    issueCategory: "Software",
    priorityLevel: "Urgent",
    description: "Need help installing required applications"
  },
  {
    ticketId: "T101",
    studentNumber: "220123456",
    fullName: "Sipho Dlamini",
    email: "sipho@uj.ac.za",
    issueCategory: "Login",
    priorityLevel: "Low",
    description: "Unable to log into student portal"
  }
];

// Q. 1.3
app.get("/mock/tickets", (req, res) => {
  res.status(200).json(mockTickets);
});

const Ticket = mongoose.model("Ticket", ticketSchema);

// =========== QUESTION 2 ===========

// Q 2.1
// POST /tickets/import
app.post("/tickets/import", async (req, res) => {
  let totalProcessed = 0;
  let totalInserted = 0;
  let totalRejected = 0;
  let rejectedTicketIds = [];
  let rejectedRecords = [];

  for (const ticket of mockTickets) {
    totalProcessed++;

    try {
      const existingTicket = await Ticket.findOne({
        ticketId: ticket.ticketId
      });

      if (existingTicket) {
        totalRejected++;

        rejectedTicketIds.push(ticket.ticketId);

        rejectedRecords.push({
          ticketId: ticket.ticketId,
          reason: "Rejected: Duplicate"
        });

        continue;
      }

      const newTicket = new Ticket(ticket);
      await newTicket.save();

      totalInserted++;

    } catch (error) {
      totalRejected++;

      rejectedTicketIds.push(ticket.ticketId);

      rejectedRecords.push({
        ticketId: ticket.ticketId,
        reason: "Rejected: Validation",
        details: error.message
      });
    }
  }

  res.status(200).json({
    totalProcessed,
    totalInserted,
    totalRejected,
    rejectedTicketIds,
    rejectedRecords
  });
});

// =========== QUESTION 3 ===========

// Q 3.1
// POST /tickets
app.post("/tickets", async (req, res) => {
  try {
    const ticket = new Ticket(req.body);
    await ticket.save();

    res.status(201).json({
      message: "Ticket created successfully",
      ticket
    });
  } catch (error) {
    res.status(400).json({
      message: "Ticket creation failed",
      error: error.message
    });
  }
});

// Q 3.2
// GET /tickets/:ticketId
app.get("/tickets/:ticketId", async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      ticketId: req.params.ticketId
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found"
      });
    }

    res.status(200).json(ticket);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching ticket",
      error: error.message
    });
  }
});

// Q 3.3
// PUT /tickets/:ticketId
app.put("/tickets/:ticketId", async (req, res) => {
  try {
    const allowedUpdates = [
      "issueCategory",
      "priorityLevel",
      "description"
    ];

    const updates = {};

    for (const field of allowedUpdates) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const ticket = await Ticket.findOneAndUpdate(
      { ticketId: req.params.ticketId },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found"
      });
    }

    res.status(200).json({
      message: "Ticket updated successfully",
      ticket
    });
  } catch (error) {
    res.status(400).json({
      message: "Ticket update failed",
      error: error.message
    });
  }
});

// Q 3.4
// DELETE /tickets/:ticketId
app.delete("/tickets/:ticketId", async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndDelete({
      ticketId: req.params.ticketId
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found"
      });
    }

    res.status(200).json({
      message: "Ticket deleted successfully",
      deletedTicket: ticket
    });
  } catch (error) {
    res.status(500).json({
      message: "Ticket delete failed",
      error: error.message
    });
  }
});

// =========== QUESTION 4 =============

// Q 4.1
// GET /tickets/category/:type
app.get("/tickets/category/:type", async (req, res) => {
  try {
    const category = req.params.type;

    const tickets = await Ticket.find({
      issueCategory: {
        $regex: new RegExp(`^${category}$`, "i")
      }
    });

    res.status(200).json(tickets);

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving tickets",
      error: error.message
    });
  }
});

// Q 4.2
// GET /tickets/priority/high
app.get("/tickets/priority/high", async (req, res) => {
  try {
    const tickets = await Ticket.find({
      priorityLevel: "High"
    });

    res.status(200).json(tickets);

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving high-priority tickets",
      error: error.message
    });
  }
});

// Q 4.3
// GET /summary
app.get("/summary", async (req, res) => {
  try {

    const totalTickets = await Ticket.countDocuments();

    const totalHigh = await Ticket.countDocuments({
      priorityLevel: "High"
    });

    const totalMedium = await Ticket.countDocuments({
      priorityLevel: "Medium"
    });

    const totalLow = await Ticket.countDocuments({
      priorityLevel: "Low"
    });

    const categoryStats = await Ticket.aggregate([
      {
        $group: {
          _id: "$issueCategory",
          count: { $sum: 1 }
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ]);

    const mostCommonCategory =
      categoryStats.length > 0
        ? categoryStats[0]._id
        : null;

    res.status(200).json({
      totalTickets,
      totalHigh,
      totalMedium,
      totalLow,
      mostCommonCategory
    });

  } catch (error) {
    res.status(500).json({
      message: "Error generating summary",
      error: error.message
    });
  }
});

app.listen(3000);