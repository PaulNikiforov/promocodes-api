import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Activation } from './Activation';

@Entity('promocodes')
@Check('chk_promocodes_discount_range', '"discount" BETWEEN 1 AND 99')
@Check('chk_promocodes_max_activations_positive', '"max_activations" > 0')
export class Promocode {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: string;

  @Column({ type: 'int' })
  discount!: number;

  @Column({ type: 'int', name: 'max_activations' })
  maxActivations!: number;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => Activation, (activation) => activation.promocode)
  activations!: Activation[];
}
