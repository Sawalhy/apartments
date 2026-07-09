import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectResponseDto } from './dto/project-response.dto';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ProjectResponseDto[]> {
    const projects = await this.prisma.project.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { apartments: true } } },
    });

    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      city: project.city,
      apartmentCount: project._count.apartments,
    }));
  }
}
