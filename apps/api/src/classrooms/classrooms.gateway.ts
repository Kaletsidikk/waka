import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { getAllowedOrigins } from '../common/origins';

@WebSocketGateway({
  namespace: '/classrooms',
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
})
export class ClassroomsGateway {
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage('joinClassroomRoom')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { classId: string },
  ) {
    if (data?.classId) {
      client.join(`class:${data.classId}`);
    }
    return { joined: data?.classId };
  }

  emitClassroomStarted(classId: string, sessionId: string) {
    this.server?.to(`class:${classId}`).emit('classroom:started', { classId, sessionId });
  }

  emitClassroomEnded(classId: string, sessionId: string) {
    this.server?.to(`class:${classId}`).emit('classroom:ended', { classId, sessionId });
  }

  emitRecordingState(classId: string, payload: { status: string; recordingId?: string }) {
    this.server?.to(`class:${classId}`).emit('recording:state', { classId, ...payload });
  }
}
