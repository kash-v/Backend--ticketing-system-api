import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/verifyToken"

const getSession = (req: Request) => {
  const token = req.headers.get("authorization")?.split(" ")[1];
  return token ? verifyToken(token) : null;
};

export async function GET(req: Request) {
  try {
    const session = getSession(req);
    if (!session) return Response.json({ err: "Auth required" }, { status: 401 });

    const me = await prisma.user.findUnique({
      where: { id: session.id },
      include: { role: true },
    });

    if (!me) return Response.json({ err: "User not found" }, { status: 404 });


    let queryFilter = {};
    if (me.role.name === "SUPPORT") queryFilter = { assignedToId: me.id };
    if (me.role.name === "USER") queryFilter = { createdById: me.id };

    const tickets = await prisma.ticket.findMany({
      where: queryFilter,
      include: { createdBy: true, assignedTo: true },
      orderBy: { createdAt: 'desc' } 
    });

    return Response.json(tickets);
  } catch (e) {
    console.error("GET tickets error:", e);
    return Response.json({ err: "Failed to fetch" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = getSession(req);
    if (!session) return Response.json({ err: "Auth required" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { title, description, priority = "LOW" } = body;

    if (!title?.trim() || !description?.trim()) {
      return Response.json({ err: "Title/Desc missing" }, { status: 400 });
    }

    if (!title || title.trim().length < 5) {
      return Response.json({ err: "Title must be 5+ chars" }, { status: 400 });
    }


    
    if (!description || description.trim().length < 10) {
      return Response.json({ err: "Description must be 10+ chars" }, { status: 400 });
    }



    const validPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];
    if (!validPriorities.includes(priority)) {
      return Response.json({ err: "Invalid priority level" }, { status: 400 });
    }

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority,
        createdById: session.id,
      },
    });

    return Response.json(ticket, { status: 201 });
  } catch (e) {
    console.error("POST ticket error:", e);
    return Response.json({ err: "Create failed" }, { status: 500 });
  }
}