import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Promocode } from './Promocode';

@Entity('activations')
@Unique('uq_activations_promocode_email', ['promocodeId', 'email'])
@Index('idx_activations_promocode_id', ['promocodeId'])
export class Activation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'promocode_id' })
  promocodeId!: string;

  @ManyToOne(() => Promocode, (promocode) => promocode.activations, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'promocode_id' })
  promocode!: Promocode;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'activated_at' })
  activatedAt!: Date;
}
