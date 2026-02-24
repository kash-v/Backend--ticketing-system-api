import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/verifyToken";
import { TicketStatus } from "@prisma/client";


const NEXT_STEP: Record<TicketStatus, TicketStatus> = {
  OPEN: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  RESOLVED: "CLOSED",
  CLOSED: "CLOSED", 
};

export async function PATCH(req: Request, { params }: any) {
  try {
    const { id } = await params;
    const tid = parseInt(id);

  
    const auth = req.headers.get("authorization")?.split(" ")[1];
    const session = auth ? verifyToken(auth) : null;
    if (!session) return Response.json({ err: "Login required" }, { status: 401 });

   
    const [me, ticket] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.id }, include: { role: true } }),
      prisma.ticket.findUnique({ where: { id: tid } })
    ]);

    if (!me || !ticket) return Response.json({ err: "Not found" }, { status: 404 });

    if (me.role.name === "SUPPORT" && ticket.assignedToId !== me.id) {
      return Response.json({ err: "Access denied: Not your ticket" }, { status: 403 });
    }

    const { status } = await req.json().catch(() => ({}));

    
    if (NEXT_STEP[ticket.status] !== status) {
      return Response.json({ 
        err: `Invalid move: ${ticket.status} -> ${status}` 
      }, { status: 400 });
    }

   
    const [updated] = await prisma.$transaction([
      prisma.ticket.update({
        where: { id: tid },
        data: { status: status as TicketStatus },
      }),
      prisma.ticketStatusLog.create({
        data: {
          ticketId: tid,
          oldStatus: ticket.status,
          newStatus: status as TicketStatus,
          changedById: me.id,
        },
      })
    ]);

    return Response.json(updated);

  } catch (e) {
    console.error("Status update error:", e);
    return Response.json({ err: "Update failedr" }, { status: 500 });
  }
}