import Job from '../models/Job.js';
import logger from '../utils/logger.js';

/**
 * Check and deactivate jobs past their application deadline
 * This should be run periodically (e.g., every hour via cron)
 */
export const deactivateExpiredJobs = async () => {
  try {
    const now = new Date();
    
    // Find all active jobs with deadlines that have passed
    const expiredJobs = await Job.updateMany(
      {
        status: 'active',
        applicationDeadline: { $lt: now, $ne: null }
      },
      {
        $set: { status: 'closed' }
      }
    );

    if (expiredJobs.modifiedCount > 0) {
      logger.info(`Deactivated ${expiredJobs.modifiedCount} expired job(s)`);
    }

    return {
      success: true,
      deactivated: expiredJobs.modifiedCount
    };
  } catch (error) {
    logger.error('Error deactivating expired jobs:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Manual endpoint to trigger job expiration check
 */
export const checkExpiredJobs = async (req, res) => {
  try {
    const result = await deactivateExpiredJobs();
    
    res.status(200).json({
      success: true,
      message: `Checked and deactivated ${result.deactivated} expired job(s)`,
      data: result
    });
  } catch (error) {
    logger.error('Error in checkExpiredJobs endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check expired jobs'
    });
  }
};

/**
 * Start automatic job expiration checking
 * Runs every hour
 */
export const startJobExpirationScheduler = () => {
  // Run immediately on startup
  deactivateExpiredJobs();
  
  // Then run every hour (3600000 ms)
  setInterval(() => {
    deactivateExpiredJobs();
  }, 3600000); // 1 hour
  
  logger.info('Job expiration scheduler started (runs every hour)');
};
