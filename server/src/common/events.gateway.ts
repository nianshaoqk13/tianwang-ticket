import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`WebSocket 连接: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`WebSocket 断开: ${client.id}`);
  }

  // 用户加入房间
  handleJoin(client: Socket, userId: string) {
    client.join(`user:${userId}`);
    this.logger.log(`用户 ${userId} 加入房间`);
  }

  // 广播事件
  emitToAll(event: string, data: any) {
    this.server?.emit(event, data);
  }

  emitToUser(userId: string, event: string, data: any) {
    this.server?.to(`user:${userId}`).emit(event, data);
  }
}
