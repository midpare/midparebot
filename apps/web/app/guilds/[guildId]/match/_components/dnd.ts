import type { DragEvent } from 'react';

/**
 * 끌고 있는 멤버 ID를 dataTransfer에 실어 나릅니다.
 * 컴포넌트가 draggingMemberId 상태를 들고 있을 필요가 없어집니다.
 */

export function startMemberDrag(event: DragEvent, memberId: string) {
  event.dataTransfer.setData('text/plain', memberId);
  event.dataTransfer.effectAllowed = 'move';
}

export function allowMemberDrop(event: DragEvent) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
}

export function readDraggedMemberId(event: DragEvent): string | null {
  return event.dataTransfer.getData('text/plain') || null;
}