'use client';

import { Rendering } from '@/types';
import { TextBlock } from './TextBlock';
import { SingleImage } from './SingleImage';
import { TableBlock } from './TableBlock';
import { SectionBlock } from './SectionBlock';
import { VideoPlayer } from './VideoPlayer';
import { AudioPlayer } from './AudioPlayer';
import { MermaidBlock } from './MermaidBlock';
import { ChartBlock } from './ChartBlock';
import { RowBlock } from './RowBlock';
import { ColumnBlock } from './ColumnBlock';
import { CardBlock } from './CardBlock';
import { TabsBlock } from './TabsBlock';
import { DividerBlock } from './DividerBlock';
import { ModalBlock } from './ModalBlock';
import { IconBlock } from './IconBlock';
import { ButtonBlock } from './ButtonBlock';
import { CheckboxBlock } from './CheckboxBlock';
import { ChoiceBlock } from './ChoiceBlock';

interface RenderingBlockProps {
  rendering: Rendering;
  path?: number[];  // Path for edit context (e.g., [0, 2] means renderings[0].children[2])
}

export function RenderingBlock({ rendering, path = [] }: RenderingBlockProps) {
  switch (rendering.type) {
    case 'text':
      return <TextBlock rendering={rendering} path={path} />;
    case 'image':
      return <SingleImage rendering={rendering} path={path} />;
    case 'table':
      return <TableBlock rendering={rendering} path={path} />;
    case 'section':
      return <SectionBlock rendering={rendering} path={path} />;
    case 'video':
      return <VideoPlayer rendering={rendering} path={path} />;
    case 'audio':
      return <AudioPlayer rendering={rendering} path={path} />;
    case 'mermaid':
      return <MermaidBlock rendering={rendering} />;
    case 'chart':
      return <ChartBlock rendering={rendering} path={path} />;
    case 'row':
      return <RowBlock rendering={rendering} path={path} />;
    case 'column':
      return <ColumnBlock rendering={rendering} path={path} />;
    case 'card':
      return <CardBlock rendering={rendering} path={path} />;
    case 'tabs':
      return <TabsBlock rendering={rendering} path={path} />;
    case 'divider':
      return <DividerBlock rendering={rendering} path={path} />;
    case 'modal':
      return <ModalBlock rendering={rendering} path={path} />;
    case 'icon':
      return <IconBlock rendering={rendering} path={path} />;
    case 'button':
      return <ButtonBlock rendering={rendering} path={path} />;
    case 'checkbox':
      return <CheckboxBlock rendering={rendering} path={path} />;
    case 'choice':
      return <ChoiceBlock rendering={rendering} path={path} />;
    default:
      console.warn('Unknown rendering type:', (rendering as Rendering).type);
      return (
        <pre className="bg-slate-100 p-4 rounded-lg text-sm overflow-auto">
          {JSON.stringify(rendering, null, 2)}
        </pre>
      );
  }
}
