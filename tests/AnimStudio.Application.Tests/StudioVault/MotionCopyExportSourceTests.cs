using AnimStudio.Api.Controllers;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class MotionCopyExportSourceTests
{
    [Fact]
    public void Video_cartoon_renders_get_their_own_project_and_anything_else_stays_motion_copy()
    {
        Assert.Equal("Video Cartoons", MotionCopyExportSource.For(" Video-Cartoon ").ProjectName);
        Assert.Equal(MotionCopyExportSource.MotionCopy, MotionCopyExportSource.For(null));
        Assert.Equal(MotionCopyExportSource.MotionCopy, MotionCopyExportSource.For("../../etc"));
    }
}
