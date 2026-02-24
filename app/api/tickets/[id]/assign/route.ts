import { prisma } from "@/lib/prisma";

import { verifyToken } from "@/lib/verifyToken";

export async function PATCH(req: Request, { params }: any) {
  try {
    const { id } = await params;
    const ticketId = parseInt(id);

    const auth = req.headers.get("authorization")?.split(" ")[1];

    const user = auth ? verifyToken(auth) : null;

    if (!user) return Response.json({ err: "Unauthenticated" }, { status: 401 });

   
    const [me, body] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.id }, include: { role: true } }),
      req.json().catch(() => ({}))
    ]);

    if (me?.role?.name !== "MANAGER") {
      return Response.json({ err: "Managers only" }, { status: 403 });
    }



    const { assignedToId } = body;
    if (!assignedToId) return Response.json({ err: "No assignee provided" }, { status: 400 });

  
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return Response.json({ err: "Ticket missing" }, { status: 404 });

    const target = await prisma.user.findUnique({ 
      where: { id: assignedToId }, 
      include: { role: true } 
    });

    if (target?.role?.name !== "SUPPORT") {
      return Response.json({ err: "Invalid target user" }, { status: 400 });
    }



    const res = await prisma.ticket.update({
      where: { id: ticketId },
      data: { assignedToId },
    });

    return Response.json(res);

  } catch (e) {
    console.error("Patch Error:", e);
    return Response.json({ err: "Internal failure" }, { status: 500 });
  }
}







