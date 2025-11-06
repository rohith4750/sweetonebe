import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { generatePDFReport } from '../utils/pdf-export';
import { generateExcelReport } from '../utils/excel-export';

export const getDailyProductionSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date } = (req as any).query;
    const targetDate = date ? new Date(date as string) : new Date();

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const result = await query(
      `SELECT pl.*, fg.name as sweet_name, fg.sweet_id
       FROM ProductionLog pl
       JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
       WHERE pl.production_date >= $1 AND pl.production_date <= $2`,
      [startOfDay, endOfDay]
    );

    const productionLogs = result.rows;

    const summary = productionLogs.reduce((acc: Record<string, { quantity_produced: number; wastage: number; count: number }>, log: any) => {
      const sweetName = log.sweet_name;
      if (!acc[sweetName]) {
        acc[sweetName] = {
          quantity_produced: 0,
          wastage: 0,
          count: 0,
        };
      }
      acc[sweetName].quantity_produced += log.quantity_produced;
      acc[sweetName].wastage += log.wastage || 0;
      acc[sweetName].count += 1;
      return acc;
    }, {} as Record<string, { quantity_produced: number; wastage: number; count: number }>);

    res.json({
      date: targetDate.toISOString().split('T')[0],
      summary: Object.entries(summary).map(([name, data]) => {
        const typedData = data as { quantity_produced: number; wastage: number; count: number };
        return {
          sweet_name: name,
          quantity_produced: typedData.quantity_produced,
          wastage: typedData.wastage,
          count: typedData.count,
        };
      }),
      total_productions: productionLogs.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getDistributionPerBranch = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date } = (req as any).query;

    const where: any = {};
    if (start_date && end_date) {
      where.date = {
        gte: new Date(start_date as string),
        lte: new Date(end_date as string),
      };
    }

    let sql = `
      SELECT dl.*, fg.name as sweet_name, fg.sweet_id, b.name as branch_name, b.branch_id
      FROM DistributionLog dl
      JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
      JOIN Branches b ON dl.to_branch = b.branch_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    sql += ' ORDER BY dl.date DESC';

    const result = await query(sql, params);
    const distributions = result.rows;

    const summary = distributions.reduce((acc: Record<string, Record<string, number>>, dist: any) => {
      const branchName = dist.branch_name;
      if (!acc[branchName]) {
        acc[branchName] = {};
      }
      const sweetName = dist.sweet_name;
      if (!acc[branchName][sweetName]) {
        acc[branchName][sweetName] = 0;
      }
      acc[branchName][sweetName] += dist.quantity_sent;
      return acc;
    }, {} as Record<string, Record<string, number>>);

    res.json({
      period: {
        start: start_date || 'all',
        end: end_date || 'all',
      },
      distribution: Object.entries(summary).map(([branch, sweets]) => {
        const typedSweets = sweets as Record<string, number>;
        return {
          branch_name: branch,
          sweets: Object.entries(typedSweets).map(([sweet, quantity]) => ({
            sweet_name: sweet,
            quantity_sent: quantity as number,
          })),
        };
      }),
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getBranchSalesPerformance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date } = (req as any).query;

    let sql = `
      SELECT o.*, b.name as branch_name, b.branch_id
      FROM Orders o
      JOIN Branches b ON o.branch_id = b.branch_id
      WHERE o.status = 'completed'
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    sql += ' ORDER BY o.created_at DESC';

    const ordersResult = await query(sql, params);
    const orders = ordersResult.rows;

    // Fetch order items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const itemsResult = await query(
          `SELECT oi.*, fg.name as sweet_name
           FROM OrderItems oi
           JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
           WHERE oi.order_id = $1`,
          [order.order_id]
        );
        return {
          ...order,
          OrderItems: itemsResult.rows,
        };
      })
    );

    const summary = ordersWithItems.reduce((acc: Record<string, { total_amount: number; order_count: number; items_sold: Record<string, { quantity: number; revenue: number }> }>, order: any) => {
      const branchName = order.branch_name;
      if (!acc[branchName]) {
        acc[branchName] = {
          total_amount: 0,
          order_count: 0,
          items_sold: {},
        };
      }
      acc[branchName].total_amount += order.total_amount;
      acc[branchName].order_count += 1;

      order.OrderItems.forEach((item: any) => {
        const sweetName = item.sweet_name;
        if (!acc[branchName].items_sold[sweetName]) {
          acc[branchName].items_sold[sweetName] = {
            quantity: 0,
            revenue: 0,
          };
        }
        acc[branchName].items_sold[sweetName].quantity += item.quantity;
        acc[branchName].items_sold[sweetName].revenue += item.total;
      });

      return acc;
    }, {} as Record<string, { total_amount: number; order_count: number; items_sold: Record<string, { quantity: number; revenue: number }> }>);

    res.json({
      period: {
        start: start_date || 'all',
        end: end_date || 'all',
      },
      performance: Object.entries(summary).map(([branch, data]) => {
        const typedData = data as { total_amount: number; order_count: number; items_sold: Record<string, { quantity: number; revenue: number }> };
        return {
          branch_name: branch,
          total_revenue: typedData.total_amount,
          order_count: typedData.order_count,
          items_sold: Object.entries(typedData.items_sold).map(([sweet, info]) => {
            const typedInfo = info as { quantity: number; revenue: number };
            return {
              sweet_name: sweet,
              quantity: typedInfo.quantity,
              revenue: typedInfo.revenue,
            };
          }),
        };
      }),
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getRawMaterialUsage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date } = (req as any).query;

    let sql = `
      SELECT pl.*, fg.sweet_id, r.recipe_id, r.material_id, r.quantity_required, rm.name as material_name
      FROM ProductionLog pl
      JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
      JOIN Recipes r ON fg.sweet_id = r.sweet_id
      JOIN RawMaterials rm ON r.material_id = rm.material_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND pl.production_date >= $${paramCount} AND pl.production_date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    const result = await query(sql, params);
    const productionLogs = result.rows;

    const usage = productionLogs.reduce((acc: Record<string, { quantity_used: number; wastage: number; production_count: number }>, log: any) => {
      const materialName = log.material_name;
      if (!acc[materialName]) {
        acc[materialName] = {
          quantity_used: 0,
          wastage: 0,
          production_count: 0,
        };
      }
      const quantityUsed = parseFloat(log.quantity_required) * parseFloat(log.quantity_produced);
      acc[materialName].quantity_used += quantityUsed;
      acc[materialName].wastage += (parseFloat(log.wastage || 0)) * parseFloat(log.quantity_required);
      acc[materialName].production_count += 1;
      return acc;
    }, {} as Record<string, { quantity_used: number; wastage: number; production_count: number }>);

    res.json({
      period: {
        start: start_date || 'all',
        end: end_date || 'all',
      },
      usage: Object.entries(usage).map(([material, data]) => {
        const typedData = data as { quantity_used: number; wastage: number; production_count: number };
        return {
          material_name: material,
          quantity_used: typedData.quantity_used,
          wastage: typedData.wastage,
          production_count: typedData.production_count,
        };
      }),
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rawMaterialsResult = await query('SELECT * FROM RawMaterials');
    const rawMaterials = rawMaterialsResult.rows;
    
    const finishedGoodsResult = await query('SELECT * FROM FinishedGoods');
    const finishedGoods = finishedGoodsResult.rows;

    const alerts = {
      raw_materials_low: rawMaterials
        .filter((material: any) => material.current_stock <= material.reorder_level)
        .map((material: any) => ({
          material_id: material.material_id,
          name: material.name,
          current_stock: material.current_stock,
          reorder_level: material.reorder_level,
          unit: material.unit,
        })),
      finished_goods_low: finishedGoods
        .filter((good: any) => good.current_stock <= good.reorder_level)
        .map((good: any) => ({
          sweet_id: good.sweet_id,
          name: good.name,
          current_stock: good.current_stock,
          reorder_level: good.reorder_level,
        })),
    };

    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const exportPDFReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { report_type, ...params } = (req as any).query;

    if (!report_type) {
      throw new AppError('Report type is required', 400);
    }

    let reportData: any = {};

    // Fetch data based on report type
    switch (report_type) {
      case 'daily_production': {
        const { date } = params;
        const targetDate = date ? new Date(date as string) : new Date();
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        const result = await query(
          `SELECT pl.*, fg.name as sweet_name, fg.sweet_id
           FROM ProductionLog pl
           JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
           WHERE pl.production_date >= $1 AND pl.production_date <= $2`,
          [startOfDay, endOfDay]
        );

        reportData = {
          title: 'Daily Production Summary',
          date: targetDate.toISOString().split('T')[0],
          data: result.rows,
        };
        break;
      }
      case 'distribution': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT dl.*, fg.name as sweet_name, b.name as branch_name
          FROM DistributionLog dl
          JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
          JOIN Branches b ON dl.to_branch = b.branch_id
          WHERE 1=1
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const result = await query(sql, params2);

        reportData = {
          title: 'Distribution per Branch',
          data: result.rows,
        };
        break;
      }
      case 'sales': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT o.*, b.name as branch_name
          FROM Orders o
          JOIN Branches b ON o.branch_id = b.branch_id
          WHERE o.status = 'completed'
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const ordersResult = await query(sql, params2);
        const ordersWithItems = await Promise.all(
          ordersResult.rows.map(async (order) => {
            const itemsResult = await query(
              `SELECT oi.*, fg.name as sweet_name
               FROM OrderItems oi
               JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
               WHERE oi.order_id = $1`,
              [order.order_id]
            );
            return {
              ...order,
              OrderItems: itemsResult.rows,
            };
          })
        );

        reportData = {
          title: 'Branch Sales Performance',
          data: ordersWithItems,
        };
        break;
      }
      case 'raw_materials': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT pl.*, fg.sweet_id, r.recipe_id, r.material_id, r.quantity_required, rm.name as material_name
          FROM ProductionLog pl
          JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
          JOIN Recipes r ON fg.sweet_id = r.sweet_id
          JOIN RawMaterials rm ON r.material_id = rm.material_id
          WHERE 1=1
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND pl.production_date >= $${paramCount} AND pl.production_date <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const result = await query(sql, params2);

        reportData = {
          title: 'Raw Material Usage',
          data: result.rows,
        };
        break;
      }
      default:
        throw new AppError('Invalid report type', 400);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${report_type}_report.pdf"`);

    const pdfBuffer = await generatePDFReport(report_type as string, reportData);
    res.send(pdfBuffer);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const exportExcelReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { report_type, ...params } = (req as any).query;

    if (!report_type) {
      throw new AppError('Report type is required', 400);
    }

    let reportData: any = {};

    // Fetch data based on report type
    switch (report_type) {
      case 'daily_production': {
        const { date } = params;
        const targetDate = date ? new Date(date as string) : new Date();
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        const result = await query(
          `SELECT pl.*, fg.name as sweet_name, fg.sweet_id
           FROM ProductionLog pl
           JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
           WHERE pl.production_date >= $1 AND pl.production_date <= $2`,
          [startOfDay, endOfDay]
        );

        reportData = {
          title: 'Daily Production Summary',
          date: targetDate.toISOString().split('T')[0],
          data: result.rows,
        };
        break;
      }
      case 'distribution': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT dl.*, fg.name as sweet_name, b.name as branch_name
          FROM DistributionLog dl
          JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
          JOIN Branches b ON dl.to_branch = b.branch_id
          WHERE 1=1
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const result = await query(sql, params2);

        reportData = {
          title: 'Distribution per Branch',
          data: result.rows,
        };
        break;
      }
      case 'sales': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT o.*, b.name as branch_name
          FROM Orders o
          JOIN Branches b ON o.branch_id = b.branch_id
          WHERE o.status = 'completed'
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const ordersResult = await query(sql, params2);
        const ordersWithItems = await Promise.all(
          ordersResult.rows.map(async (order) => {
            const itemsResult = await query(
              `SELECT oi.*, fg.name as sweet_name
               FROM OrderItems oi
               JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
               WHERE oi.order_id = $1`,
              [order.order_id]
            );
            return {
              ...order,
              OrderItems: itemsResult.rows,
            };
          })
        );

        reportData = {
          title: 'Branch Sales Performance',
          data: ordersWithItems,
        };
        break;
      }
      case 'raw_materials': {
        const { start_date, end_date } = params;
        let sql = `
          SELECT pl.*, fg.sweet_id, r.recipe_id, r.material_id, r.quantity_required, rm.name as material_name
          FROM ProductionLog pl
          JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
          JOIN Recipes r ON fg.sweet_id = r.sweet_id
          JOIN RawMaterials rm ON r.material_id = rm.material_id
          WHERE 1=1
        `;
        const params2: any[] = [];
        let paramCount = 1;

        if (start_date && end_date) {
          sql += ` AND pl.production_date >= $${paramCount} AND pl.production_date <= $${paramCount + 1}`;
          params2.push(new Date(start_date as string), new Date(end_date as string));
          paramCount += 2;
        }

        const result = await query(sql, params2);

        reportData = {
          title: 'Raw Material Usage',
          data: result.rows,
        };
        break;
      }
      default:
        throw new AppError('Invalid report type', 400);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${report_type}_report.xlsx"`);

    const excelBuffer = await generateExcelReport(report_type as string, reportData);
    res.send(excelBuffer);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

