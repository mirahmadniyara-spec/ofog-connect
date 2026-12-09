import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  @Length(2, 120)
  title!: string;

  @IsArray()
  @ArrayUnique()
  @ArrayMinSize(1)
  @ArrayMaxSize(49)
  @IsString({ each: true })
  memberUserIds!: string[];
}
