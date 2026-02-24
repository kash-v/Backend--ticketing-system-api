import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/verifyToken";


async function getValidatedContext(req: Request, ticketId: number) {
  const auth = req.headers.get("authorization")?.split(" ")[1];
  const decoded = auth ? verifyToken(auth) : null;
  if (!decoded) return { error: "Unauthorized", status: 401 };

  const [user, ticket] = await Promise.all([
    prisma.user.findUnique({ where: { id: decoded.id }, include: { role: true } }),
    prisma.ticket.findUnique({ where: { id: ticketId } })
  ]);

  if (!user) return { error: "User gone", status: 404 };
  if (!ticket) return { error: "No ticket", status: 404 };

  
  const isOwner = ticket.createdById === user.id;


  const isAssignee = ticket.assignedToId === user.id;
  const isManager = user.role.name === "MANAGER";

  if (!isManager && !isOwner && !isAssignee) {
    return { error: "Access denied", status: 403 };
  }

  return { user, ticket };
}




export async function GET(req: Request, { params }: any) {
  try {
    const tid = parseInt(params.id);
    const context = await getValidatedContext(req, tid);
    
    if ("error" in context) {
      return Response.json({ err: context.error }, { status: context.status });
    }

    const feed = await prisma.ticketComment.findMany({
      where: { ticketId: tid },
      include: { user: { include: { role: true } } },
      orderBy: { createdAt: "asc" },
    });

    return Response.json(feed);
  } 
  
  catch (e) {
    console.error("Fetch comments fail:", e);
    return Response.json({ err: "Server borked" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: any) {
  try {
    const tid = parseInt(params.id);
    const ctx = await getValidatedContext(req, tid);

    if ("error" in ctx) {
      return Response.json({ err: ctx.error }, { status: ctx.status });
    }

    const { comment } = await req.json().catch(() => ({}));
    if (!comment?.trim()) {
      return Response.json({ err: "Write something first" }, { status: 400 });
    }

    const saved = await prisma.ticketComment.create({
      data: {
        ticketId: tid,
        userId: ctx.user.id,
        comment: comment.trim(),
      },
      include: { user: { include: { role: true } } },
    });

    return Response.json(saved, { status: 201 });
  } 
  
  
  catch (e) {
    console.error("Post comment fail:", e);
    return Response.json({ err: "Couldn't save comment" }, { status: 500 });
  }
}