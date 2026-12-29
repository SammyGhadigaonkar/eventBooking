import { TicketType } from '../models/TicketType.js';
import { ApiError } from '../utils/http.js';

/**
 * Atomically reserves tickets for all requested line items.
 * Guarantees zero overselling via conditional MongoDB $inc updates.
 * If any item lacks inventory, already-reserved items in this call are rolled back.
 */
export async function reserveTicketItems(requestedItems, session = null) {
  const reserved = [];
  const opts = session ? { new: true, session } : { new: true };

  try {
    for (const item of requestedItems) {
      const updated = await TicketType.findOneAndUpdate(
        {
          _id: item.ticketTypeId,
          isActive: true,
          $expr: {
            $gte: [
              { $subtract: ['$totalQuantity', { $add: ['$reservedQuantity', '$soldQuantity'] }] },
              item.quantity,
            ],
          },
        },
        { $inc: { reservedQuantity: item.quantity } },
        opts,
      );

      if (!updated) {
        const exists = await TicketType.findById(item.ticketTypeId, null, session ? { session } : undefined).lean();
        if (!exists || !exists.isActive) {
          throw new ApiError(404, 'TICKET_TYPE_NOT_FOUND', 'One of the selected ticket types is unavailable.');
        }
        const avail = Math.max(0, exists.totalQuantity - (exists.reservedQuantity + exists.soldQuantity));
        throw new ApiError(
          409,
          'INSUFFICIENT_TICKETS',
          `Only ${avail} ticket(s) left for "${exists.name}".`,
        );
      }

      reserved.push({ ticketType: updated, quantity: item.quantity });
    }
    return reserved;
  } catch (err) {
    // Manual rollback for standalone MongoDB when a subsequent line item fails
    if (!session && reserved.length > 0) {
      await releaseReservedItems(
        reserved.map((r) => ({ ticketTypeId: r.ticketType._id, quantity: r.quantity })),
        null,
      );
    }
    throw err;
  }
}

export async function releaseReservedItems(items, session = null) {
  const opts = session ? { session } : undefined;
  for (const item of items) {
    await TicketType.updateOne(
      { _id: item.ticketTypeId, reservedQuantity: { $gte: item.quantity } },
      { $inc: { reservedQuantity: -item.quantity } },
      opts,
    );
  }
}

export async function commitReservedToSold(items, session = null) {
  const opts = session ? { session } : undefined;
  for (const item of items) {
    await TicketType.updateOne(
      { _id: item.ticketTypeId, reservedQuantity: { $gte: item.quantity } },
      { $inc: { reservedQuantity: -item.quantity, soldQuantity: item.quantity } },
      opts,
    );
  }
}

export async function releaseSoldItems(items, session = null) {
  const opts = session ? { session } : undefined;
  for (const item of items) {
    await TicketType.updateOne(
      { _id: item.ticketTypeId, soldQuantity: { $gte: item.quantity } },
      { $inc: { soldQuantity: -item.quantity } },
      opts,
    );
  }
}
