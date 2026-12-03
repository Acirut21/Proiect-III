using DiyStore.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DiyStore.Api.Persistence.Configurations;

public class ShopConfiguration : IEntityTypeConfiguration<Shop>
{
    public void Configure(EntityTypeBuilder<Shop> b)
    {
        b.Property(x => x.City).HasMaxLength(100);
        b.Property(x => x.Address).HasMaxLength(200);
        b.Property(x => x.Hours).HasMaxLength(100);
        b.Property(x => x.Phone).HasMaxLength(20);
        b.Property(x => x.Email).HasMaxLength(150);
        b.Property(x => x.Slug).HasMaxLength(150);
        b.Property(x => x.ImagePath).HasMaxLength(300);
        b.HasIndex(x => x.Slug).IsUnique();
    }
}

public class ProductShopAvailabilityConfiguration : IEntityTypeConfiguration<ProductShopAvailability>
{
    public void Configure(EntityTypeBuilder<ProductShopAvailability> b)
    {
        b.HasKey(x => new { x.ProductId, x.ShopId });

        b.HasOne(x => x.Product)
            .WithMany(p => p.ShopAvailability)
            .HasForeignKey(x => x.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Shop)
            .WithMany()
            .HasForeignKey(x => x.ShopId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
